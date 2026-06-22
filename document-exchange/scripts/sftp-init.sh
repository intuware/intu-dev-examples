#!/bin/sh
# atmoz/sftp runs /etc/sftp.d/*.sh as root before starting sshd.
# The image auto-creates /home/user/upload owned by root:root which leaves the
# SFTP user unable to write or create subdirectories inside it. Fix ownership
# so the intu SFTP destination can create /upload/documents and write files.
set -eu

TARGET_DIR="/home/user/upload"
SFTP_USER="user"
SFTP_GROUP="users"

if [ -d "${TARGET_DIR}" ]; then
  chown -R "${SFTP_USER}:${SFTP_GROUP}" "${TARGET_DIR}"
  chmod 775 "${TARGET_DIR}"
fi
