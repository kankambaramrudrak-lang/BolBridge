FROM python:3.12-slim

# Prevent Python from buffering logs and keep pip installation lean
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1 \
    OMP_NUM_THREADS=2 \
    MKL_NUM_THREADS=2 \
    HF_HOME=/home/appuser/.cache/huggingface

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    libgomp1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN groupadd -r appuser && useradd -r -g appuser -m -d /home/appuser appuser \
    && mkdir -p /app/generated_audio /app/uploads /home/appuser/.cache/huggingface \
    && chown -R appuser:appuser /app /home/appuser

# Install Python dependencies
COPY requirements.txt .
RUN python -m pip install --upgrade pip && \
    python -m pip install -r requirements.txt

# Copy backend application
COPY --chown=appuser:appuser . .

# Switch to non-root user
USER appuser

# Create directories used by the application
RUN mkdir -p generated_audio uploads

EXPOSE 8000

# Health check endpoint is at /health
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]