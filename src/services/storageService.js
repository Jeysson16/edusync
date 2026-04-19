import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';

export const saveSessionAudio = async (userId, courseId, sessionId, fileOrBlob) => {
  if (!fileOrBlob) return null;
  const isVideo = fileOrBlob.type.startsWith('video/');
  const extension = isVideo ? 'mp4' : 'webm'; 
  
  const storageRef = ref(storage, `users/${userId}/courses/${courseId}/sessions/${sessionId}/media.${extension}`);
  
  const metadata = { contentType: fileOrBlob.type || (isVideo ? 'video/mp4' : 'audio/webm') };
  await uploadBytes(storageRef, fileOrBlob, metadata);
  const downloadURL = await getDownloadURL(storageRef);
  return downloadURL;
};

export const getSessionAudio = async (userId, courseId, sessionId) => {
  try {
    // We attempt audio first, if it fails maybe it's video
    // In a robust system, the type should be saved in Firestore, but for now we catch the error
    let mediaUrl = null;
    let isVideo = false;
    
    try {
      const audioRef = ref(storage, `users/${userId}/courses/${courseId}/sessions/${sessionId}/media.webm`);
      mediaUrl = await getDownloadURL(audioRef);
    } catch {
       const videoRef = ref(storage, `users/${userId}/courses/${courseId}/sessions/${sessionId}/media.mp4`);
       mediaUrl = await getDownloadURL(videoRef);
       isVideo = true;
    }
    
    return { url: mediaUrl, isVideo };
  } catch (error) {
    return { url: null, isVideo: false };
  }
};
