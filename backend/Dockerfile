FROM python:3.12-slim
WORKDIR /srv
COPY requirements*.txt ./
# 0 skips torch and the local model (use EMBEDDING_PROVIDER=gemini)
ARG LOCAL_EMBEDDINGS=1
RUN if [ "$LOCAL_EMBEDDINGS" = "1" ]; then \
      pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && \
      pip install --no-cache-dir -r requirements-local.txt; \
    else pip install --no-cache-dir -r requirements.txt; fi
COPY . .
ENV HF_HOME=/srv/uploads/.models
RUN useradd -r app && mkdir uploads && chown app uploads
USER app
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers"]
