"""Flask application for the PDF upload page."""

from flask import Flask, jsonify, request, send_from_directory

from config import Config


app = Flask(__name__, static_folder="static", static_url_path="")
app.config.from_object(Config)


@app.route("/")
def index() -> object:
    """Serve the upload page."""
    return send_from_directory(app.static_folder, "index.html")


@app.route("/upload", methods=["POST"])
def upload_file() -> tuple[object, int]:
    """Receive a multipart file and acknowledge the request."""
    uploaded_file = request.files.get("file")
    if uploaded_file is None or not uploaded_file.filename:
        return jsonify({"error": "No file selected"}), 400

    return jsonify({"status": "received"}), 200


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
