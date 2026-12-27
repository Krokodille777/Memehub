import { zodResolver } from '@hookform/resolvers/zod';
import { MAX_TAGS, createMemeSchema } from '@memehub/shared';
import { useCallback, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { buttonStyles } from '../components/button-styles';
import { Field, FormError } from '../components/Field';
import { ImagePicker } from '../components/ImagePicker';
import { useCategories, useCreateMeme } from '../hooks/use-memes';
import { exportMeme, readImage } from '../lib/caption';
import type { PickedImage } from '../lib/caption';
import { errorMessage } from '../lib/errors';
import { applyServerErrors, describeIssue } from '../lib/form-errors';
import { showToast } from '../lib/toast';

const MAX_CAPTION_LENGTH = 120;

function usePickedImage() {
  const [image, setImage] = useState<PickedImage | null>(null);
  const [error, setError] = useState<string>();
  const latestPick = useRef(0);

  const pick = useCallback(async (file: File) => {
    const pickId = ++latestPick.current;
    try {
      const picked = await readImage(file);
      if (pickId !== latestPick.current) return; // уже выбрали другой файл
      setImage(picked);
      setError(undefined);
    } catch (reason) {
      if (pickId === latestPick.current) setError((reason as Error).message);
    }
  }, []);

  return { image, error, setError, pick };
}

export function CreatePage() {
  const navigate = useNavigate();
  const categories = useCategories();
  const createMeme = useCreateMeme();
  const { image, error: imageError, setError: setImageError, pick } = usePickedImage();
  const [topText, setTopText] = useState('');
  const [bottomText, setBottomText] = useState('');

  const { register, handleSubmit, setError, formState } = useForm({
    resolver: zodResolver(createMemeSchema, { error: describeIssue }),
    defaultValues: { title: '', description: '', categoryId: '', tags: '' },
  });
  const { errors, isSubmitting } = formState;
  const isAnimation = image !== null && image.bitmap === null;
  // Ошибка может относиться ко всему списку тегов или к одному слишком длинному тегу
  const tagsError = errors.tags as
    ({ message?: string } & ({ message?: string } | undefined)[]) | undefined;
  const tagsMessage =
    tagsError &&
    (tagsError.message ??
      (Array.isArray(tagsError) ? tagsError.find((item) => item)?.message : undefined));

  const requireImage = () => {
    if (!image && !imageError) setImageError('Choose an image first.');
  };

  const submit = handleSubmit(async (input) => {
    if (!image) return;

    let file: Blob;
    try {
      file = await exportMeme(image, topText, bottomText);
    } catch (reason) {
      setImageError((reason as Error).message);
      return;
    }

    try {
      const meme = await createMeme.mutateAsync({ input, image: file });
      showToast('Meme posted');
      void navigate(`/memes/${meme.id}`);
    } catch (error) {
      if (error instanceof ApiError && error.status === 413) {
        setImageError(error.message);
      } else if (
        !applyServerErrors(error, ['title', 'description', 'categoryId', 'tags'], setError)
      ) {
        setError('root', { message: errorMessage(error) });
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        requireImage();
        void submit(event);
      }}
      className="mx-auto w-full max-w-[1200px] px-4 pb-16 sm:px-8"
    >
      <title>Post a meme | Memehub</title>
      <h1 className="font-display mt-4 mb-6 text-6xl leading-none font-black">Post a meme</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <ImagePicker
          image={image}
          topText={topText}
          bottomText={bottomText}
          error={imageError}
          onPick={pick}
        />
        <div className="space-y-5">
          {errors.root && <FormError>{errors.root.message}</FormError>}
          {isAnimation ? (
            <p className="rounded-lg bg-white p-4">
              Text can only be drawn on still images. The animation will be posted as it is.
            </p>
          ) : (
            <>
              <Field label="Top text (optional)">
                {(control) => (
                  <input
                    {...control}
                    value={topText}
                    maxLength={MAX_CAPTION_LENGTH}
                    onChange={(event) => setTopText(event.target.value)}
                  />
                )}
              </Field>
              <Field label="Bottom text (optional)">
                {(control) => (
                  <input
                    {...control}
                    value={bottomText}
                    maxLength={MAX_CAPTION_LENGTH}
                    onChange={(event) => setBottomText(event.target.value)}
                  />
                )}
              </Field>
            </>
          )}
          <Field label="Title" error={errors.title?.message}>
            {(control) => <input {...control} maxLength={100} {...register('title')} />}
          </Field>
          <Field
            label="Category"
            error={
              errors.categoryId?.message ??
              (categories.error ? 'Categories didn’t load. Reload the page.' : undefined)
            }
          >
            {(control) => (
              <select {...control} {...register('categoryId')}>
                <option value="">Choose a category</option>
                {categories.data?.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            label="Tags (optional)"
            hint={`Up to ${MAX_TAGS}, separated by commas.`}
            error={tagsMessage}
          >
            {(control) => <input {...control} placeholder="monday, coffee" {...register('tags')} />}
          </Field>
          <Field label="Description (optional)" error={errors.description?.message}>
            {(control) => (
              <textarea {...control} rows={3} maxLength={500} {...register('description')} />
            )}
          </Field>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`${buttonStyles.primary} w-full`}
          >
            {isSubmitting ? 'Posting…' : 'Post'}
          </button>
        </div>
      </div>
    </form>
  );
}
