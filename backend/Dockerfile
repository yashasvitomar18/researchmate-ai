FROM python:3.12-slim
WORKDIR /srv
COPY requirements.txt .
# CPU-only torch keeps the image far smaller
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
ENV HF_HOME=/srv/uploads/.models
RUN useradd -r app && mkdir uploads && chown app uploads
USER app
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
