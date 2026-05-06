import { supabase } from './supabase';
import { obfuscate, deobfuscate } from './security';

/**
 * Custom storage implementation for Supabase that obfuscates data in localStorage.
 * This prevents auth tokens from being visible in plain text.
 */
export const obfuscatedStorage = {
  getItem: (key: string): string | null => {
    const value = localStorage.getItem(`_m_${key}`);
    if (!value) return null;
    return deobfuscate(value);
  },
  setItem: (key: string, value: string): void => {
    localStorage.setItem(`_m_${key}`, obfuscate(value));
  },
  removeItem: (key: string): void => {
    localStorage.removeItem(`_m_${key}`);
  },
};

/**
 * Handles file uploads to Supabase Storage.
 * Used by FileUpload components throughout the admin dashboard.
 */
export const uploadFile = async (file: File, folder: string) => {
  try {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
    const filePath = `${folder}/${fileName}`;

    // Common bucket name for Murshid project assets
    // Note: Ensure this bucket exists in your Supabase dashboard
    const bucketName = 'murshid-assets';

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return null;
    }

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return publicUrl;
  } catch (error) {
    console.error('Unexpected error during file upload:', error);
    return null;
  }
};
