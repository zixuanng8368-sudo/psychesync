"use client";

import { useState } from "react";

import { uploadResourceFile } from "@/lib/storage/resource-storage";

export default function TestUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState("");

  const practitionerId =
    "759e9cde-7478-4060-85e9-5bfaa2ec5710";

  async function handleUpload() {
    if (!file) {
      return;
    }

    try {
      const path = await uploadResourceFile(
        file,
        "images"
      );

      setResult(path);

      console.log("Uploaded file:", path);
    } catch (error) {
      console.error(error);
    }
  }

  return (
    <div className="space-y-4 p-6">
      <input
        type="file"
        accept="image/*"
        onChange={(event) => {
          setFile(event.target.files?.[0] ?? null);
        }}
      />

      <button
        type="button"
        onClick={handleUpload}
        disabled={!file}
        className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
      >
        Upload
      </button>

      {result && (
        <pre className="rounded-md bg-muted p-4">
          {result}
        </pre>
      )}
    </div>
  );
}