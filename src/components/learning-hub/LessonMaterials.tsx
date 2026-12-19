import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  addLessonMaterial,
  deleteLessonMaterial,
  listLessonMaterials,
} from "@/lib/learning-hub.functions";
import { resourceStorageKey } from "@/lib/learning-hub.rules";
import { EmptyState, ErrorNote, Loading } from "./kit";

const MAX_BYTES = 25 * 1024 * 1024;
const BUCKET = "learning-hub";

type Material = {
  id: string;
  title: string;
  storage_key: string;
  media_type: string;
  created_at: string;
};

/** Files for one lesson. Stored privately under resources/<lesson_id>/ and only reach learners through RLS. */
export function LessonMaterials({ lessonId }: { lessonId: string }) {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listLessonMaterials);
  const addFn = useServerFn(addLessonMaterial);
  const deleteFn = useServerFn(deleteLessonMaterial);
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const materialsQ = useQuery({
    queryKey: ["learning-materials", lessonId],
    queryFn: () => listFn({ data: { lessonId } }),
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["learning-materials", lessonId] });

  const deleteM = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: refresh,
  });

  async function upload(file: File) {
    setUploadError(null);
    if (file.size > MAX_BYTES) {
      setUploadError("Files must be 25 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      const key = resourceStorageKey(lessonId, file.name, Date.now());
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(key, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (uploadError) throw new Error(uploadError.message);
      await addFn({
        data: {
          lessonId,
          title: file.name.slice(0, 200),
          storageKey: key,
          mediaType: file.type || "application/octet-stream",
        },
      });
      refresh();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const materials = (materialsQ.data ?? []) as Material[];

  return (
    <section aria-labelledby={`materials-${lessonId}`} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 id={`materials-${lessonId}`} className="font-display text-base">
          Materials
        </h4>
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            id={`materials-input-${lessonId}`}
            aria-label="Upload material"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="mr-1 h-3 w-3 animate-spin" />
            ) : (
              <Upload className="mr-1 h-3 w-3" />
            )}
            Upload file
          </Button>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Files are private. Learners see them only once the lesson is published and they are enrolled
        in a class that delivers it.
      </p>
      <ErrorNote error={uploadError ? new Error(uploadError) : null} />
      <ErrorNote error={materialsQ.error ?? deleteM.error} />
      {materialsQ.isLoading ? <Loading /> : null}
      {materialsQ.isSuccess && materials.length === 0 ? (
        <EmptyState>No materials yet.</EmptyState>
      ) : null}
      <ul className="divide-y divide-border">
        {materials.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{m.title}</p>
              <p className="text-xs text-muted-foreground">{m.media_type}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deleteM.isPending}
              onClick={() => deleteM.mutate(m.id)}
              aria-label={`Remove ${m.title}`}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
