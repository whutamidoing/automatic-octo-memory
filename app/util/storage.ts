import { supabase } from "./supabase";

type UploadImageProps = {
  file: File;
  bucket: string;
  path: string;
};
type DeleteImageProps = {
  path: string;
  bucket: string;
};

export const uploadImage = async ({ file, bucket, path }: UploadImageProps) => {
  console.log("UPLOADING IMAGE");
  console.log(file);

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      upsert: true,
      cacheControl: "0",
    });

  if (error) {
    console.error(error);
    return null;
  }

  const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(path);

  return publicUrl.publicUrl;
};

export const deleteImage = async ({ path, bucket }: DeleteImageProps) => {
  const { data, error } = await supabase.storage.from(bucket).remove([path]);
  if (error) {
    console.error(error);
    return null;
  }
  const { data: publicUrl } = supabase.storage.from(bucket).getPublicUrl(path);

  return publicUrl.publicUrl;
};
