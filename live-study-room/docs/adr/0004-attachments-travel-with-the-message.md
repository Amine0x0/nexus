# Attachments travel with the message and target the subject's File upload module

Files are sent in the same request as the message text (multipart) to the room and DM send routes,
with one progress bar for the whole send. Nothing is stored until the message is, so there are no
orphan uploads to clean up. Files live in a Docker volume folder on the backend, not in the
database, and are only downloadable by people who can read that room or DM. The scope is the full
"File upload and management" minor module: images + documents, type/size checks in the browser AND
on the server, previews, progress, and delete (deleting the message deletes its files).

## Considered Options

- Upload each file first, then send ids: per-file progress, but files picked and never sent are left
  behind and need a cleanup job.
