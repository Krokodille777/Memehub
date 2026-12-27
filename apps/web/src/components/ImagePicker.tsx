import { useEffect, useRef, useState } from 'react';
import { IMAGE_TYPES, drawMeme } from '../lib/caption';
import type { PickedImage } from '../lib/caption';

interface ImagePickerProps {
  image: PickedImage | null;
  topText: string;
  bottomText: string;
  error: string | undefined;
  onPick: (file: File) => void;
}

export function ImagePicker({ image, topText, bottomText, error, onPick }: ImagePickerProps) {
  const [isDragging, setIsDragging] = useState(false);

  // Картинку можно вставить из буфера обмена. Вставку текста в поля не трогаем
  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const file = event.clipboardData?.files[0];
      if (file) onPick(file);
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [onPick]);

  return (
    <div>
      <label
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) onPick(file);
        }}
        className={`focus-within:outline-ink relative block cursor-pointer focus-within:outline-3 ${
          isDragging ? 'bg-white' : 'bg-chroma'
        }`}
      >
        <input
          type="file"
          accept={IMAGE_TYPES.join(',')}
          aria-label="Choose an image"
          aria-describedby={error ? 'image-error' : undefined}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onPick(file);
            event.target.value = ''; // чтобы тот же файл можно было выбрать снова
          }}
          className="sr-only"
        />
        {image ? (
          <Preview image={image} topText={topText} bottomText={bottomText} />
        ) : (
          <span className="flex aspect-4/3 flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="meme-text text-6xl sm:text-7xl">Your image here</span>
            <span className="text-lg font-medium">
              Drop it, paste it or click to choose. JPEG, PNG, WebP or GIF.
            </span>
          </span>
        )}
      </label>
      {error && (
        <p id="image-error" role="alert" className="text-danger mt-2 font-medium">
          {error}
        </p>
      )}
      {image && <p className="text-muted mt-2 text-sm">Click the image to choose another one.</p>}
    </div>
  );
}

type PreviewProps = Pick<ImagePickerProps, 'topText' | 'bottomText'> & { image: PickedImage };

function Preview({ image, topText, bottomText }: PreviewProps) {
  const { file, bitmap } = image;
  return bitmap ? (
    <CanvasPreview bitmap={bitmap} topText={topText} bottomText={bottomText} />
  ) : (
    <AnimationPreview file={file} />
  );
}

// Рисует та же функция, что готовит файл к отправке, поэтому превью совпадает с результатом
function CanvasPreview(props: { bitmap: ImageBitmap; topText: string; bottomText: string }) {
  const { bitmap, topText, bottomText } = props;
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let isCurrent = true;
    if (ref.current) void drawMeme(ref.current, bitmap, topText, bottomText, () => isCurrent);
    return () => {
      isCurrent = false;
    };
  }, [bitmap, topText, bottomText]);

  return <canvas ref={ref} className="mx-auto block max-h-[75vh] max-w-full" />;
}

function AnimationPreview({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return <img ref={ref} alt="Your animation" className="mx-auto block max-h-[75vh] max-w-full" />;
}
