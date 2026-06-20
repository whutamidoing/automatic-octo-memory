import { supabase } from "./supabase";

type UploadImageProps = {
  file: File;
  bucket: string;
  path: string;
};

export const uploadImage = async ({ file, bucket, path }: UploadImageProps) => {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      upsert: true,
    });

  if (error) {
    console.error(error);
    return null;
  }

  const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(path);

  return publicUrl.publicUrl;
};
