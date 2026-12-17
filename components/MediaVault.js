"use client";

import { useEffect, useState } from "react";
import {
  exportDeviceMediaToFolder,
  listDeviceMedia,
  requestPersistentDeviceStorage,
  selectDeviceMediaFolder
} from "@/lib/local-media";

function MediaVaultItem({ entry }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(entry.blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [entry.blob]);
  const isImage = entry.blob.type.startsWith("image/");
  const isVideo = entry.blob.type.startsWith("video/");
  return (
    <article className="tile media-vault-item">
      {isImage && url && <img src={url} alt="" />}
      {isVideo && url && <video controls src={url} />}
      <h3>{entry.key.split("/").pop()}</h3>
      <p>{entry.blob.type || "file"} · {Math.ceil(entry.blob.size / 1024)} KB</p>
      {url && <a className="text-link" href={url} download={entry.key.split("/").pop()}>Download</a>}
    </article>
  );
}

export default function MediaVault() {
  const [entries, setEntries] = useState([]);
  const [folderName, setFolderName] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  async function refresh() {
    setError("");
    try {
      const media = await listDeviceMedia();
      setEntries(media);
    } catch (refreshError) {
      setError(refreshError.message);
    }
  }

  useEffect(() => {
    refresh();
    requestPersistentDeviceStorage().catch((storageError) => {
      setError(storageError.message);
    });
  }, []);

  async function chooseFolder() {
    setError("");
    setStatus("");
    try {
      const name = await selectDeviceMediaFolder();
      setFolderName(name);
      const count = await exportDeviceMediaToFolder();
      setStatus(`${count} media file(s) saved in the MUDZI Media folder.`);
    } catch (folderError) {
      setError(folderError.message);
    }
  }

  async function exportMedia() {
    setError("");
    setStatus("");
    try {
      const count = await exportDeviceMediaToFolder();
      setStatus(`${count} media file(s) saved in the MUDZI Media folder.`);
    } catch (folderError) {
      setError(folderError.message);
    }
  }

  return (
    <div>
      <div className="media-vault-controls">
        <button className="btn" type="button" onClick={chooseFolder}>Choose MUDZI Media folder</button>
        <button className="btn secondary" type="button" onClick={exportMedia}>Save all media to folder</button>
        <button className="btn secondary" type="button" onClick={refresh}>Refresh</button>
      </div>
      {folderName && <p className="media-vault-status">Selected folder: {folderName}</p>}
      {status && <p className="media-vault-status">{status}</p>}
      {error && <p className="media-vault-error">{error}</p>}
      <p className="media-vault-description">
        Media is stored in this browser&apos;s private device vault. Choose a visible folder to also save copies there.
      </p>
      <div className="grid">
        {entries.map((entry) => <MediaVaultItem entry={entry} key={entry.key} />)}
      </div>
      {!entries.length && <p>No media is stored on this device yet.</p>}
    </div>
  );
}
