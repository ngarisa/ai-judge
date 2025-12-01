import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { uploadSubmissions, UploadResponse } from '../api/submissions';
import Button from '../components/Button';
import Card from '../components/Card';

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<{ name: string; size: number } | null>(null);

  const uploadMutation = useMutation({
    mutationFn: uploadSubmissions,
    onSuccess: (data: UploadResponse) => {
      alert(
        `Upload successful!\nSubmissions: ${data.submissionsInserted}\nQuestions: ${data.questionsUpserted}\nAnswers: ${data.answersInserted}`
      );
      setFile(null);
      setPreview(null);
    },
    onError: (error: Error) => {
      alert(`Upload failed: ${error.message}`);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setPreview({
        name: selectedFile.name,
        size: selectedFile.size,
      });
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    const text = await file.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch (error) {
      alert('Invalid JSON file');
      return;
    }

    uploadMutation.mutate(data);
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <Card className="p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Upload Submissions</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select JSON File
            </label>
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
          </div>

          {preview && (
            <div className="p-4 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-700">
                <strong>File:</strong> {preview.name}
              </p>
              <p className="text-sm text-gray-700">
                <strong>Size:</strong> {(preview.size / 1024).toFixed(2)} KB
              </p>
            </div>
          )}

          <Button
            onClick={handleUpload}
            disabled={!file || uploadMutation.isPending}
          >
            {uploadMutation.isPending ? 'Uploading...' : 'Upload & Ingest'}
          </Button>
        </div>
      </Card>
    </div>
  );
}

