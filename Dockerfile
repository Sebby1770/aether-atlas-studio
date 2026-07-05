FROM python:3.12-slim

WORKDIR /app

COPY aether_atlas/ aether_atlas/
COPY app.py .
COPY static/ static/
COPY data/ data/

EXPOSE 8765

CMD ["python3", "app.py", "--host", "0.0.0.0", "--port", "8765"]