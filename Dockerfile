FROM python:3.10-slim

# 1. Install MORE system dependencies (YOLO & OpenCV need these to process images)
RUN apt-get update && apt-get install -y \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# 2. Optimization: Copy requirements first to leverage Docker cache
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 3. Copy application files
COPY . .

# 4. IMPORTANT: Render ignores EXPOSE. 
# It uses the $PORT env var, but keeping this for documentation is fine.
EXPOSE 10000

# 5. Start server using Gunicorn (Production Grade)
# This automatically binds to the port Render provides ($PORT)
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-10000} app:app"]