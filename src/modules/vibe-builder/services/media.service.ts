import { ModuleName } from '@/constant/modules.constants';
import { getPreSignedUrlForUpload } from '@/lib/api/services/storage.service';

const projectKey = import.meta.env.VITE_X_BLOCKS_KEY || '';

const getLocalImageUrl = (file: File) =>
  new Promise<{ fileId: string; imageUrl: string }>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () =>
      resolve({
        fileId: `local-${Date.now()}-${file.name}`,
        imageUrl: String(reader.result),
      });
    reader.onerror = () => reject(new Error('Failed to read local image'));
    reader.readAsDataURL(file);
  });

export const uploadVibeImage = async (file: File) => {
  try {
    const presigned = await getPreSignedUrlForUpload({
      name: file.name,
      projectKey,
      itemId: '',
      metaData: JSON.stringify({ source: 'vibe-builder' }),
      accessModifier: 'Public',
      configurationName: 'Default',
      parentDirectoryId: '',
      tags: 'vibe-builder',
      moduleName: ModuleName.DefaultConstruct,
    });

    if (!presigned.isSuccess || !presigned.uploadUrl) {
      throw new Error('Failed to prepare SELISE Media Block upload');
    }

    const uploadResponse = await fetch(presigned.uploadUrl, {
      method: 'PUT',
      body: file,
      headers: {
        'Content-Type': file.type,
        'x-ms-blob-type': 'BlockBlob',
      },
    });

    if (!uploadResponse.ok) {
      throw new Error(`Media upload failed: ${uploadResponse.statusText}`);
    }

    return {
      fileId: presigned.fileId || '',
      imageUrl: presigned.uploadUrl.split('?')[0],
    };
  } catch {
    return getLocalImageUrl(file);
  }
};
