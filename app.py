import base64
import cv2
import numpy as np
from flask import Flask, request, jsonify, Response, stream_with_context
from flask_cors import CORS
from ultralytics import YOLO
import sys
import threading
import time

app = Flask(__name__)
CORS(app)  # Allow cross-origin requests from the React frontend

# ── Thread-safe model access ─────────────────────────────────────────────────
model_lock = threading.Lock()

print("Loading YOLO model...")
try:
    model = YOLO('yolov8s.pt')
    print("YOLO model loaded successfully.")
except Exception as e:
    print(f"Failed to load YOLO model: {e}")
    sys.exit(1)


# ── /detect  (POST) ──────────────────────────────────────────────────────────
# Accepts a base64 JPEG frame and returns the person count.
@app.route('/detect', methods=['POST'])
def detect():
    try:
        data = request.json
        if not data or 'image' not in data:
            return jsonify({'error': 'No image provided'}), 400

        image_data = data['image']
        if not image_data:
            return jsonify({'personCount': 0}), 200

        # Strip data-URL prefix and fix padding
        b64_img = image_data.split(',')[1] if ',' in image_data else image_data
        b64_img += '=' * ((4 - len(b64_img) % 4) % 4)

        img_bytes = base64.b64decode(b64_img)
        np_arr   = np.frombuffer(img_bytes, np.uint8)
        img      = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if img is None:
            return jsonify({'error': 'Failed to decode image'}), 400

        # YOLOv8 inference — tuned for crowd accuracy:
        #   conf=0.25  → removes false positives (shadows, bags, etc.)
        #   iou=0.45   → prevents double-counting overlapping people
        #   imgsz=640  → high-res scan, spots people in the background
        #   classes=[0]→ person class only, fastest possible inference
        with model_lock:
            results = model.predict(img, conf=0.25, iou=0.45, imgsz=640,
                                    classes=[0], verbose=False)

        person_count = sum(len(r.boxes) for r in results)
        return jsonify({'personCount': person_count}), 200

    except Exception as e:
        print(f"[/detect] Error: {e}")
        return jsonify({'error': str(e)}), 500


# ── /stream  (GET) ───────────────────────────────────────────────────────────
# RTSP → MJPEG bridge.
# Usage:  GET http://localhost:5000/stream?url=rtsp://user:pass@192.168.x.x/...
#
# OpenCV's VideoCapture handles RTSP natively, then we re-encode each frame as
# JPEG and push it as a multipart/x-mixed-replace stream — exactly the format
# that <img> tags can display live in the browser.
@app.route('/stream')
def stream():
    stream_url = request.args.get('url')
    if not stream_url:
        return jsonify({'error': 'Missing ?url= parameter'}), 400

    # ── 1. HTTP Streams (IP Webcam, etc) ─────────────────────────
    # For HTTP streams, proxy the RAW byte stream directly!
    # No OpenCV decoding -> Zero lag, zero CPU latency, pristine quality.
    if stream_url.lower().startswith('http'):
        import urllib.request
        import ssl
        try:
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            req = urllib.request.urlopen(stream_url, context=ctx)
            def generate_raw():
                while True:
                    chunk = req.read(8192)
                    if not chunk:
                        break
                    yield chunk
            return Response(
                stream_with_context(generate_raw()),
                mimetype=req.headers.get('Content-Type', 'multipart/x-mixed-replace; boundary=frame'),
                headers={
                    'Access-Control-Allow-Origin': '*',
                    'Cache-Control': 'no-cache, no-store, must-revalidate',
                    'X-Accel-Buffering': 'no',
                }
            )
        except Exception as e:
            print(f"[/stream] HTTP Proxy Error for {stream_url}: {e}")
            return jsonify({'error': str(e)}), 502

    # ── 2. RTSP Streams ──────────────────────────────────────────
    # Browsers cannot natively play RTSP, so we decode it frame-by-frame 
    # via OpenCV and compress it back on-the-fly to MJPEG.
    def generate_frames(url: str):
        print(f"[/stream] Opening OpenCV stream: {url}")
        # CAP_FFMPEG explicitly disables internal buffering to reduce lag
        cap = cv2.VideoCapture(url, cv2.CAP_FFMPEG)

        if not cap.isOpened():
            print(f"[/stream] Failed to open: {url}")
            error_img = np.zeros((240, 426, 3), dtype=np.uint8)
            cv2.putText(error_img, 'Cannot open stream', (30, 120),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0, 0, 255), 2)
            _, buf = cv2.imencode('.jpg', error_img)
            yield (b'--frame\r\nContent-Type: image/jpeg\r\n\r\n' +
                   buf.tobytes() + b'\r\n')
            return

        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        try:
            while True:
                ret, frame = cap.read()
                if not ret:
                    # Try to reconnect once before giving up
                    cap.release()
                    time.sleep(1)
                    cap = cv2.VideoCapture(url)
                    if not cap.isOpened():
                        break
                    continue

                # Encode frame as JPEG
                encode_params = [cv2.IMWRITE_JPEG_QUALITY, 80]
                ret, buffer = cap.imencode('.jpg', frame, encode_params) \
                    if hasattr(cap, 'imencode') else cv2.imencode('.jpg', frame, encode_params)

                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' +
                       buffer.tobytes() +
                       b'\r\n')

        finally:
            cap.release()
            print(f"[/stream] Closed stream: {url}")

    return Response(
        stream_with_context(generate_frames(stream_url)),
        mimetype='multipart/x-mixed-replace; boundary=frame',
        headers={
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'X-Accel-Buffering': 'no',  # disable nginx buffering if behind a proxy
        }
    )


# ── /health  (GET) ───────────────────────────────────────────────────────────
@app.route('/health')
def health():
    return jsonify({'status': 'ok', 'model': 'yolov8s'}), 200


if __name__ == '__main__':
    print("Starting YOLO + Stream server on port 5000...")
    print("  POST /detect  → YOLOv8 person count from base64 frame")
    print("  GET  /stream  → RTSP/HTTP → MJPEG bridge (use ?url=rtsp://...)")
    # threaded=True so /stream and /detect run concurrently
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)
