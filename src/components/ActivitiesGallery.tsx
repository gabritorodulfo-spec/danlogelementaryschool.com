import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACTIVITIES_GALLERY,
  ActivityCategory,
  ActivityPhotoItem,
} from '../data/schoolData';
import { ActivityPostCategory, ActivityPostItem } from '../types/schoolConfig';
import { ResilientImage } from './ResilientImage';

export interface ActivityPostFormPayload {
  title: string;
  category: ActivityPostCategory;
  dateConducted: string;
  participants: string;
  location: string;
  description: string;
  imageFile?: File | null;
}

interface ActivitiesGalleryProps {
  accentColor: string;
  customPosts: ActivityPostItem[];
  hasHydrated?: boolean;
  canAo2Manage?: boolean;
  onCreateActivityPost?: (
    payload: ActivityPostFormPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateActivityPost?: (
    postId: string,
    payload: ActivityPostFormPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteActivityPost?: (postId: string) => Promise<{ ok: boolean; error?: string }>;
}

const CATEGORIES: ActivityCategory[] = [
  'All Activities',
  'STEM & Labs',
  'Arts & Music',
  'Athletics & Field',
];

type MergedActivityItem = ActivityPhotoItem & {
  isCustom?: boolean;
  authorRole?: 'Teacher' | 'Principal' | 'AO-II';
  authorName?: string;
  authorAccountId?: string;
  createdAt?: string;
};

export function ActivitiesGallery({
  accentColor,
  customPosts,
  hasHydrated = true,
  canAo2Manage = false,
  onCreateActivityPost,
  onUpdateActivityPost,
  onDeleteActivityPost,
}: ActivitiesGalleryProps) {
  const [activeCategory, setActiveCategory] = useState<ActivityCategory>('All Activities');
  const [lightboxPhoto, setLightboxPhoto] = useState<MergedActivityItem | null>(null);

  // AO-II Inline Management State
  const [editorMode, setEditorMode] = useState<'closed' | 'add' | 'edit'>('closed');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<ActivityPostCategory>('STEM & Labs');
  const [formDate, setFormDate] = useState('');
  const [formParticipants, setFormParticipants] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImageFile, setFormImageFile] = useState<File | null>(null);
  const [formPreviewUrl, setFormPreviewUrl] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState('');

  const mergedPhotos: MergedActivityItem[] = useMemo(() => {
    if (hasHydrated || customPosts.length > 0) {
      return customPosts.map((p) => ({
        ...p,
        isCustom: true,
      }));
    }
    return ACTIVITIES_GALLERY;
  }, [customPosts, hasHydrated]);

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'All Activities') return mergedPhotos;
    return mergedPhotos.filter((item) => item.category === activeCategory);
  }, [activeCategory, mergedPhotos]);

  useEffect(() => {
    return () => {
      if (formPreviewUrl && formPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(formPreviewUrl);
      }
    };
  }, [formPreviewUrl]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const pool = filteredPhotos.length > 0 ? filteredPhotos : mergedPhotos;
        if (pool.length === 0) return;
        const idx = pool.findIndex((p) => p.id === lightboxPhoto.id);
        const base = idx === -1 ? 0 : idx;
        const nextIdx =
          e.key === 'ArrowRight'
            ? (base + 1) % pool.length
            : (base - 1 + pool.length) % pool.length;
        setLightboxPhoto(pool[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxPhoto, filteredPhotos, mergedPhotos]);

  const stepPhoto = (dir: 'prev' | 'next') => {
    if (!lightboxPhoto) return;
    const pool = filteredPhotos.length > 0 ? filteredPhotos : mergedPhotos;
    if (pool.length === 0) return;
    const idx = pool.findIndex((p) => p.id === lightboxPhoto.id);
    const base = idx === -1 ? 0 : idx;
    const nextIdx =
      dir === 'next' ? (base + 1) % pool.length : (base - 1 + pool.length) % pool.length;
    setLightboxPhoto(pool[nextIdx]);
  };

  const closeEditor = () => {
    setEditorMode('closed');
    setEditingId(null);
    setFormTitle('');
    setFormCategory('STEM & Labs');
    setFormDate('');
    setFormParticipants('');
    setFormLocation('');
    setFormDescription('');
    setFormImageFile(null);
    if (formPreviewUrl && formPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(formPreviewUrl);
    }
    setFormPreviewUrl('');
    setFeedbackError('');
  };

  const openAddEditor = () => {
    setLightboxPhoto(null);
    setConfirmDeleteId(null);
    setFeedbackError('');
    setFeedbackSuccess('');
    setEditingId(null);
    setFormTitle('');
    setFormCategory('STEM & Labs');
    setFormDate(
      new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    );
    setFormParticipants('');
    setFormLocation('');
    setFormDescription('');
    setFormImageFile(null);
    if (formPreviewUrl && formPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(formPreviewUrl);
    }
    setFormPreviewUrl('');
    setEditorMode('add');
  };

  const openEditEditor = (item: MergedActivityItem) => {
    setLightboxPhoto(null);
    setConfirmDeleteId(null);
    setFeedbackError('');
    setFeedbackSuccess('');
    setEditingId(item.id);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormDate(item.dateConducted);
    setFormParticipants(item.participants);
    setFormLocation(item.location);
    setFormDescription(item.description);
    setFormImageFile(null);
    if (formPreviewUrl && formPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(formPreviewUrl);
    }
    setFormPreviewUrl(item.image);
    setEditorMode('edit');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    if (formPreviewUrl && formPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(formPreviewUrl);
    }
    setFormImageFile(file);
    setFormPreviewUrl(file ? URL.createObjectURL(file) : '');
  };

  const handleSaveEditor = async (e: FormEvent) => {
    e.preventDefault();
    setFeedbackError('');
    setFeedbackSuccess('');

    const title = formTitle.trim();
    const description = formDescription.trim();
    if (title.length < 3 || description.length < 5) {
      setFeedbackError('Enter an activity title (3+ chars) and description (5+ chars).');
      return;
    }

    const payload: ActivityPostFormPayload = {
      title,
      category: formCategory,
      dateConducted:
        formDate.trim() ||
        new Date().toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }),
      participants: formParticipants.trim() || 'Danlog Elementary Pupils',
      location: formLocation.trim() || 'Danlog Elementary Campus',
      description,
      imageFile: formImageFile,
    };

    setIsSaving(true);
    if (editorMode === 'edit' && editingId && onUpdateActivityPost) {
      const res = await onUpdateActivityPost(editingId, payload);
      setIsSaving(false);
      if (!res.ok) {
        setFeedbackError(res.error || 'Could not save activity changes.');
        return;
      }
      closeEditor();
      setFeedbackSuccess(`Saved changes to "${title}".`);
      return;
    }

    if (editorMode === 'add' && onCreateActivityPost) {
      const res = await onCreateActivityPost(payload);
      setIsSaving(false);
      if (!res.ok) {
        setFeedbackError(res.error || 'Could not publish new activity.');
        return;
      }
      closeEditor();
      setFeedbackSuccess(`Added and saved "${title}" to Student Life & Activities Conducted.`);
      return;
    }

    setIsSaving(false);
  };

  const handleDeleteItem = async (item: MergedActivityItem) => {
    if (!onDeleteActivityPost) return;
    setDeletingId(item.id);
    setFeedbackError('');
    setFeedbackSuccess('');
    const res = await onDeleteActivityPost(item.id);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (!res.ok) {
      setFeedbackError(res.error || 'Could not delete activity.');
      return;
    }
    if (lightboxPhoto?.id === item.id) {
      setLightboxPhoto(null);
    }
    if (editingId === item.id) {
      closeEditor();
    }
    setFeedbackSuccess(`Deleted "${item.title}" from Student Life & Activities Conducted.`);
  };

  return (
    <section id="activities" className="py-16 lg:py-24 bg-transparent border-b border-[#D2DFD7]">
      <div className="max-w-[1200px] mx-auto px-6 space-y-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="text-xs font-medium" style={{ color: accentColor }}>
              Student Life &amp; Activities Conducted
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-[#111315]">
              Photos from science fairs, recitals, botanical labs, and field days.
            </h2>
            <p className="text-sm md:text-base text-[#525866]">
              Explore school-wide events and student activities documented across Kindergarten
              through Grade 6.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <div
              role="group"
              aria-label="Filter conducted activities by category"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-white/90 rounded-lg border border-[#D2DFD7] shadow-xs"
            >
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    aria-pressed={active}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0F3D2E] text-white shadow-xs'
                        : 'text-[#3F4A44] hover:text-[#111315]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {canAo2Manage && onCreateActivityPost && (
              <button
                type="button"
                onClick={openAddEditor}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white rounded-lg shadow-xs hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Activity</span>
              </button>
            )}
          </div>
        </div>

        {canAo2Manage && (feedbackSuccess || feedbackError) && (
          <div className="space-y-2">
            {feedbackSuccess && (
              <div
                role="status"
                className="rounded-xl border border-[#047857] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#047857] flex items-center justify-between gap-2"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{feedbackSuccess}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setFeedbackSuccess('')}
                  aria-label="Dismiss notification"
                  className="text-[#047857] hover:opacity-75 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {feedbackError && editorMode === 'closed' && (
              <div
                role="alert"
                className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#B91C1C] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{feedbackError}</span>
              </div>
            )}
          </div>
        )}

        {filteredPhotos.length === 0 ? (
          <div className="rounded-2xl border border-[#D2DFD7] bg-white/95 p-10 text-center space-y-3">
            <p className="text-sm font-medium text-[#111315]">
              No conducted activities in this category yet.
            </p>
            {canAo2Manage && onCreateActivityPost && (
              <button
                type="button"
                onClick={openAddEditor}
                style={{ backgroundColor: accentColor }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Student Life Activity</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredPhotos.map((item) => {
              const isConfirming = confirmDeleteId === item.id;
              const isDeleting = deletingId === item.id;
              return (
                <article
                  key={item.id}
                  className="group rounded-2xl border border-[#D2DFD7] bg-white/95 backdrop-blur-xs overflow-hidden flex flex-col shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPhoto(item)}
                    aria-label={`View full photograph of ${item.title}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[#EAEDF1] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset"
                  >
                    <ResilientImage
                      key={item.image}
                      src={item.image}
                      alt={item.imageAlt}
                      title={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                      containerClassName="w-full h-full"
                    />
                  </button>

                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="text-xs text-[#525866] flex flex-wrap items-center gap-2">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.dateConducted}</span>
                        {item.authorName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {item.authorName} ({item.authorRole})
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#111315]">
                        {item.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#525866]">{item.description}</p>
                    </div>

                    <div className="pt-3 border-t border-[#E2E5E9] space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#525866]">
                        <span className="truncate">{item.location}</span>
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(item)}
                          style={{ color: accentColor }}
                          className="font-semibold hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Enlarge Photo
                        </button>
                      </div>

                      {canAo2Manage && (onUpdateActivityPost || onDeleteActivityPost) && (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                          <span className="text-[10px] font-semibold text-[#047857]">
                            AO-II Controls
                          </span>
                          <div className="flex items-center gap-1.5">
                            {onUpdateActivityPost && (
                              <button
                                type="button"
                                onClick={() => openEditEditor(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#111315] bg-[#F8FAFC] hover:bg-[#EAEDF1] border border-[#DCE0E6] rounded-md cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                            )}
                            {onDeleteActivityPost &&
                              (isConfirming ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => void handleDeleteItem(item)}
                                    className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md cursor-pointer disabled:opacity-60"
                                  >
                                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeleting}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 text-[11px] font-medium text-[#525866] bg-[#F8FAFC] border border-[#DCE0E6] rounded-md cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-md cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Delete</span>
                                </button>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* AO-II Add / Edit & Save Modal */}
      {canAo2Manage && editorMode !== 'closed' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            editorMode === 'edit'
              ? 'Edit Student Life & Activities Conducted'
              : 'Add Student Life & Activities Conducted'
          }
          onClick={closeEditor}
        >
          <form
            onSubmit={handleSaveEditor}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-[#E2E5E9] shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E2E5E9] pb-3">
              <div>
                <p className="text-xs font-semibold" style={{ color: accentColor }}>
                  AO-II Student Life &amp; Activities Manager
                </p>
                <h3 className="font-display text-xl font-semibold text-[#111315]">
                  {editorMode === 'edit'
                    ? 'Edit & Save Activity Conducted'
                    : 'Add New Student Life Activity'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                aria-label="Close activity editor"
                className="p-2 rounded-lg border border-[#DCE0E6] text-[#525866] hover:text-[#111315] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {feedbackError && (
              <div
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{feedbackError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Activity Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g., Grade 6 Science Investigatory Showcase"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Category *
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as ActivityPostCategory)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                >
                  <option value="STEM & Labs">STEM &amp; Labs</option>
                  <option value="Arts & Music">Arts &amp; Music</option>
                  <option value="Athletics & Field">Athletics &amp; Field</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Date Conducted
                </label>
                <input
                  type="text"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  placeholder="e.g., December 2, 2026"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Participants / Grade Level
                </label>
                <input
                  type="text"
                  value={formParticipants}
                  onChange={(e) => setFormParticipants(e.target.value)}
                  placeholder="e.g., Grades 4–6 Pupils"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#111315] mb-1">
                  Campus Location
                </label>
                <input
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="e.g., Main Academic Hall"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111315] mb-1">
                Activity Description *
              </label>
              <textarea
                rows={4}
                required
                value={formDescription}
                onChange={(e) => setFormDescription(e.target.value)}
                placeholder="Describe the activity conducted and key pupil highlights..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#DCE0E6] bg-[#F8F9FA]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#111315]">
                Activity Photograph (PNG, JPG, WEBP)
              </span>
              <label className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-dashed border-[#A7F3D0] bg-[#F0FDF4]/60 hover:bg-[#ECFDF5] p-3.5 cursor-pointer">
                {formPreviewUrl ? (
                  <img
                    src={formPreviewUrl}
                    alt="Activity preview"
                    className="w-28 h-20 object-cover rounded-lg border border-[#DCE0E6] shrink-0"
                  />
                ) : (
                  <div className="w-28 h-20 rounded-lg bg-white border border-[#DCE0E6] flex items-center justify-center shrink-0">
                    <Camera className="w-5 h-5 text-[#047857]" />
                  </div>
                )}
                <div className="space-y-1 text-center sm:text-left">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {formImageFile
                        ? formImageFile.name
                        : editorMode === 'edit'
                          ? 'Upload Replacement Photo (Optional)'
                          : 'Choose Activity Photo'}
                    </span>
                  </span>
                  <p className="text-[11px] text-[#525866]">
                    Leave unchanged to keep the existing photo.
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-[#E2E5E9]">
              <button
                type="button"
                onClick={closeEditor}
                className="px-4 py-2 text-xs font-semibold text-[#525866] bg-[#F8F9FA] hover:bg-[#EAEDF1] border border-[#DCE0E6] rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                style={{ backgroundColor: accentColor }}
                className="px-5 py-2 text-xs font-semibold text-white rounded-lg hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {isSaving
                  ? 'Saving...'
                  : editorMode === 'edit'
                    ? 'Save Changes'
                    : 'Save New Activity'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Activity Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111315]/85 backdrop-blur-xs p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="activity-photo-title"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#E2E5E9] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#E2E5E9]">
              <div className="text-xs text-[#525866] truncate">
                {lightboxPhoto.category} · {lightboxPhoto.dateConducted} · {lightboxPhoto.location}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {canAo2Manage && onUpdateActivityPost && (
                  <button
                    type="button"
                    onClick={() => openEditEditor(lightboxPhoto)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#111315] bg-[#F8FAFC] hover:bg-[#EAEDF1] border border-[#DCE0E6] rounded-lg cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
                {canAo2Manage && onDeleteActivityPost && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteItem(lightboxPhoto)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => stepPhoto('prev')}
                  aria-label="Previous activity photo"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2E5E9] text-[#111315] hover:bg-[#F2F4F6] cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepPhoto('next')}
                  aria-label="Next activity photo"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[#E2E5E9] text-[#111315] hover:bg-[#F2F4F6] cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(null)}
                  aria-label="Close photo viewer"
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-[#111315] text-white hover:bg-[#272B30] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="aspect-[16/10] w-full bg-[#EAEDF1]">
              <ResilientImage
                key={lightboxPhoto.image}
                src={lightboxPhoto.image}
                alt={lightboxPhoto.imageAlt}
                title={lightboxPhoto.title}
                className="w-full h-full object-cover"
                containerClassName="w-full h-full"
              />
            </div>

            <div className="p-6 md:p-8 space-y-2">
              <h3
                id="activity-photo-title"
                className="font-display text-2xl font-semibold text-[#111315]"
              >
                {lightboxPhoto.title}
              </h3>
              <p className="text-xs font-medium" style={{ color: accentColor }}>
                {lightboxPhoto.participants}
                {lightboxPhoto.authorName
                  ? ` · Posted by ${lightboxPhoto.authorName} (${lightboxPhoto.authorRole})`
                  : ''}
              </p>
              <p className="text-sm leading-relaxed text-[#525866] pt-1">
                {lightboxPhoto.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
