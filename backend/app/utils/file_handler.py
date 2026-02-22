import os
import uuid
import zipfile

from fastapi import UploadFile, HTTPException, status

from app.config import get_settings

settings = get_settings()


def validate_zip_file(file: UploadFile) -> None:
    if not file.filename or not file.filename.lower().endswith(".zip"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only ZIP files are allowed.",
        )

    if file.content_type and file.content_type not in (
        "application/zip",
        "application/x-zip-compressed",
        "application/octet-stream",
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file content type. Only ZIP files are allowed.",
        )


async def save_upload_file(file: UploadFile, subfolder: str = "") -> tuple[str, int]:
    """Save an uploaded file and return (file_path, file_size)."""
    upload_dir = os.path.join(settings.UPLOAD_DIR, subfolder)
    os.makedirs(upload_dir, exist_ok=True)

    ext = os.path.splitext(file.filename or "file.zip")[1]
    unique_name = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(upload_dir, unique_name)

    content = await file.read()
    file_size = len(content)

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds the {settings.MAX_UPLOAD_SIZE_MB}MB limit.",
        )

    # Verify it's a valid ZIP archive
    try:
        import io
        with zipfile.ZipFile(io.BytesIO(content)) as zf:
            if zf.testzip() is not None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Uploaded ZIP file is corrupted.",
                )
    except zipfile.BadZipFile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid ZIP file.",
        )

    with open(file_path, "wb") as f:
        f.write(content)

    return file_path, file_size
