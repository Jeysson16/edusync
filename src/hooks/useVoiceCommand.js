import { useState, useEffect, useCallback } from 'react';

export function useVoiceCommand(onCommandParsed) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);
  const [recognition, setRecognition] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const reco = new SpeechRecognition();
        reco.continuous = false;
        reco.interimResults = false;
        reco.lang = 'es-ES'; // Assumes Spanish context from prompt

        reco.onresult = (event) => {
          const text = event.results[0][0].transcript;
          setTranscript(text);
          if (onCommandParsed) {
            onCommandParsed(text);
          }
        };

        reco.onerror = (event) => {
          setError(event.error);
          setIsListening(false);
        };

        reco.onend = () => {
          setIsListening(false);
        };

        setRecognition(reco);
      } else {
        setError('not-supported');
      }
    }
  }, [onCommandParsed]);

  const toggleListening = useCallback(() => {
    if (!recognition) return;
    
    if (isListening) {
      recognition.stop();
    } else {
      setTranscript('');
      setError(null);
      recognition.start();
      setIsListening(true);
    }
  }, [recognition, isListening]);

  return { isListening, transcript, error, toggleListening, supported: !!recognition };
}
