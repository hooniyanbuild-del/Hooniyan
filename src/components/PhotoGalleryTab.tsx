import React, { useState, useEffect, useMemo } from 'react';
import {
  Camera,
  Upload,
  SplitSquareVertical,
  ImageIcon,
  X,
  Trash2,
  Pencil,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  Clock,
} from 'lucide-react';
import { Milestone, SitePhoto, UserRole } from '../types/project';
import { BeforeAfterSlider } from './BeforeAfterSlider';
import {
  formatDateInputToDisplay,
  formatTimeInputToDisplay,
  parseDisplayDateToInput,
  parseDisplayTimeToInput,
} from '../utils/photoDateTime';

interface PhotoGalleryTabProps {
  photos: SitePhoto[];
  milestones?: Milestone[];
  currentRole: UserRole;
  initialEditPhotoId?: string | null;
  onClearInitialEditPhoto?: () => void;
  onOpenUploadModal: () => void;
  onDeletePhoto?: (photoId: string) => Promise<void> | void;
  onUpdatePhoto?: (
    photoId: string,
    updates: {
      title: string;
      description: string;
      phaseName: string;
      date?: string;
      time?: string;
    }
  ) => Promise<void> | void;
}

export const PhotoGalleryTab: React.FC<PhotoGalleryTabProps> = ({
  photos,
  milestones = [],
  currentRole,
  initialEditPhotoId,
  onClearInitialEditPhoto,
  onOpenUploadModal,
  onDeletePhoto,
  onUpdatePhoto,
}) => {
  const [selectedPhoto, setSelectedPhoto] = useState<SitePhoto | null>(null);
  const [viewMode, setViewMode] = useState<'grouped' | 'latest' | 'comparison'>('grouped');
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<string>('ALL');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editingPhotoId, setEditingPhotoId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPhase, setEditPhase] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const beforeAfterPhotos = useMemo(
    () => photos.filter((p) => Boolean(p.beforeImageUrl)),
    [photos]
  );

  // Order phases following milestone order when possible
  const milestoneOrderMap = useMemo(() => {
    const map = new Map<string, { index: number; progressPercent: number }>();
    milestones.forEach((m, idx) => {
      map.set(m.name, { index: idx, progressPercent: m.progressPercent });
    });
    return map;
  }, [milestones]);

  const phaseGroups = useMemo(() => {
    const groups = new Map<string, SitePhoto[]>();
    photos.forEach((photo) => {
      const key = photo.phaseName || '[belum diisi]';
      const existing = groups.get(key) || [];
      existing.push(photo);
      groups.set(key, existing);
    });

    return Array.from(groups.entries())
      .map(([phaseName, items]) => ({
        phaseName,
        items,
        order: milestoneOrderMap.get(phaseName)?.index ?? 999,
        progressPercent: milestoneOrderMap.get(phaseName)?.progressPercent,
      }))
      .sort((a, b) => a.order - b.order);
  }, [photos, milestoneOrderMap]);

  const filteredPhotos = useMemo(() => {
    if (selectedPhaseFilter === 'ALL') return photos;
    return photos.filter((p) => (p.phaseName || '[belum diisi]') === selectedPhaseFilter);
  }, [photos, selectedPhaseFilter]);

  const filteredGroups = useMemo(() => {
    if (selectedPhaseFilter === 'ALL') return phaseGroups;
    return phaseGroups.filter((g) => g.phaseName === selectedPhaseFilter);
  }, [phaseGroups, selectedPhaseFilter]);

  // Reset phase filter if filtered phase no longer has photos
  useEffect(() => {
    if (
      selectedPhaseFilter !== 'ALL' &&
      !phaseGroups.some((g) => g.phaseName === selectedPhaseFilter)
    ) {
      setSelectedPhaseFilter('ALL');
    }
  }, [phaseGroups, selectedPhaseFilter]);

  useEffect(() => {
    if (!initialEditPhotoId || currentRole !== 'pengawas') return;
    const target = photos.find((p) => p.id === initialEditPhotoId);
    if (target) {
      setViewMode('grouped');
      setSelectedPhaseFilter('ALL');
      setSelectedPhoto(null);
      setConfirmDeleteId(null);
      setEditingPhotoId(target.id);
      setEditTitle(target.title);
      setEditDesc(target.description);
      setEditPhase(target.phaseName);
      setEditDate(parseDisplayDateToInput(target.date));
      setEditTime(parseDisplayTimeToInput(target.time));
      onClearInitialEditPhoto?.();
    }
  }, [initialEditPhotoId, photos, currentRole, onClearInitialEditPhoto]);

  // Keyboard arrow navigation in preview modal
  const selectedIndex = selectedPhoto
    ? filteredPhotos.findIndex((p) => p.id === selectedPhoto.id)
    : -1;

  useEffect(() => {
    if (!selectedPhoto || editingPhotoId === selectedPhoto.id) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' && selectedIndex > 0) {
        setSelectedPhoto(filteredPhotos[selectedIndex - 1]);
      } else if (
        e.key === 'ArrowRight' &&
        selectedIndex >= 0 &&
        selectedIndex < filteredPhotos.length - 1
      ) {
        setSelectedPhoto(filteredPhotos[selectedIndex + 1]);
      } else if (e.key === 'Escape') {
        setSelectedPhoto(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPhoto, selectedIndex, filteredPhotos, editingPhotoId]);

  const handleConfirmDelete = async (photoId: string) => {
    if (!onDeletePhoto || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeletePhoto(photoId);
      setConfirmDeleteId(null);
      if (selectedPhoto?.id === photoId) {
        setSelectedPhoto(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStartEdit = (photo: SitePhoto) => {
    setConfirmDeleteId(null);
    setEditingPhotoId(photo.id);
    setEditTitle(photo.title);
    setEditDesc(photo.description);
    setEditPhase(photo.phaseName);
    setEditDate(parseDisplayDateToInput(photo.date));
    setEditTime(parseDisplayTimeToInput(photo.time));
  };

  const handleSaveEdit = async (photoId: string) => {
    if (!onUpdatePhoto || isSavingEdit) return;
    setIsSavingEdit(true);
    try {
      const updates = {
        title: editTitle.trim() || '[belum diisi]',
        description: editDesc.trim() || '[belum diisi]',
        phaseName: editPhase || '[belum diisi]',
        date: formatDateInputToDisplay(editDate),
        time: formatTimeInputToDisplay(editTime),
      };
      await onUpdatePhoto(photoId, updates);
      if (selectedPhoto?.id === photoId) {
        setSelectedPhoto({
          ...selectedPhoto,
          ...updates,
          category: updates.phaseName,
        });
      }
      setEditingPhotoId(null);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const renderPhotoCard = (photo: SitePhoto, showPhaseBadge: boolean) => {
    const isEditingThis = editingPhotoId === photo.id;
    return (
      <div
        key={photo.id}
        onClick={() => !isEditingThis && setSelectedPhoto(photo)}
        className="bg-[#282929] border border-[#444545] hover:border-[#f95700]/60 rounded-2xl overflow-hidden shadow-lg cursor-pointer group flex flex-col transition-colors"
      >
        <div className="relative aspect-4/3 bg-black overflow-hidden">
          <img
            src={photo.imageUrl}
            alt={photo.title}
            className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          />
          {showPhaseBadge && (
            <div className="absolute top-2 left-2 max-w-[75%] truncate bg-black/75 backdrop-blur-sm px-2 py-0.5 rounded-md text-[10px] font-semibold text-gray-100 border border-white/10">
              {photo.phaseName || '[belum diisi]'}
            </div>
          )}
          {photo.beforeImageUrl && (
            <div className="absolute top-2 right-2 bg-[#f95700]/90 px-2 py-0.5 rounded-md text-[9px] font-bold text-white">
              Sebelum-Sesudah
            </div>
          )}
        </div>

        <div className="p-3.5 flex-1 flex flex-col justify-between">
          {isEditingThis ? (
            <div
              className="space-y-2 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Judul foto..."
                className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2.5 py-1.5 text-white"
              />
              {milestones.length > 0 && (
                <select
                  value={editPhase}
                  onChange={(e) => setEditPhase(e.target.value)}
                  className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2.5 py-1.5 text-white"
                >
                  {milestones.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] text-gray-400 mb-0.5">Tanggal</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2 py-1 text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-gray-400 mb-0.5">Waktu (WIB)</label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2 py-1 text-white"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder="Catatan / deskripsi..."
                className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg p-2 text-white resize-none"
              />
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingPhotoId(null)}
                  className="px-2.5 py-1 text-gray-400 hover:text-white"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={isSavingEdit}
                  onClick={() => handleSaveEdit(photo.id)}
                  className="flex items-center space-x-1 bg-[#f95700] text-white px-3 py-1 rounded-lg font-bold"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingEdit ? 'Menyimpan...' : 'Simpan'}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <h4 className="text-xs font-bold text-white line-clamp-1">{photo.title}</h4>
                <p className="text-[11px] text-gray-400 mt-1 line-clamp-2">{photo.description}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#3d3e3e] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] text-gray-400">
                  {photo.date} • {photo.time}
                </span>

                {currentRole === 'pengawas' && (
                  <div
                    className="flex items-center space-x-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {confirmDeleteId === photo.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleConfirmDelete(photo.id)}
                          className="text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 rounded-lg"
                        >
                          {isDeleting ? '...' : 'Ya, Hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[10px] text-gray-400 hover:text-white px-1.5 py-1"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <>
                        {onUpdatePhoto && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(photo)}
                            className="flex items-center space-x-1 text-[10px] font-semibold text-gray-200 hover:text-white bg-[#202121] border border-[#3d3e3e] px-2 py-1 rounded-lg"
                          >
                            <Pencil className="w-3 h-3 text-[#f95700]" />
                            <span>Koreksi</span>
                          </button>
                        )}
                        {onDeletePhoto && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(photo.id)}
                            className="flex items-center space-x-1 text-[10px] font-semibold text-red-400 hover:text-red-300 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded-lg"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 w-full max-w-[1600px] mx-auto pb-20 sm:pb-8">
      {/* Header */}
      <div className="bg-[#282929] border border-[#444545] rounded-3xl p-4 sm:p-5 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Camera className="w-5 h-5 text-[#f95700]" />
              Dokumentasi Foto Berkala
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Total {photos.length} foto • {phaseGroups.length} tahapan terdokumentasi
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {photos.length > 0 && (
              <div className="flex items-center bg-[#202121] border border-[#3d3e3e] p-1 rounded-xl text-[11px]">
                <button
                  type="button"
                  onClick={() => setViewMode('grouped')}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors flex items-center space-x-1 ${
                    viewMode === 'grouped'
                      ? 'bg-[#f95700] text-white font-bold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Per Tahapan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('latest')}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors flex items-center space-x-1 ${
                    viewMode === 'latest'
                      ? 'bg-[#f95700] text-white font-bold'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Terbaru</span>
                </button>
                {beforeAfterPhotos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setViewMode('comparison')}
                    className={`px-2.5 py-1.5 rounded-lg font-medium transition-colors flex items-center space-x-1 ${
                      viewMode === 'comparison'
                        ? 'bg-[#f95700] text-white font-bold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <SplitSquareVertical className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sebelum-Sesudah</span>
                  </button>
                )}
              </div>
            )}

            {currentRole === 'pengawas' && (
              <button
                type="button"
                onClick={onOpenUploadModal}
                className="flex items-center space-x-1.5 bg-[#f95700] hover:bg-[#e04e00] text-white px-3.5 py-2 rounded-xl text-xs font-bold shadow-md shadow-[#f95700]/20 transition-all"
              >
                <Upload className="w-4 h-4" />
                <span>Unggah Foto</span>
              </button>
            )}
          </div>
        </div>

        {/* Stage Filter Pills */}
        {photos.length > 0 && viewMode !== 'comparison' && phaseGroups.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 pt-2 border-t border-[#3d3e3e]">
            <button
              type="button"
              onClick={() => setSelectedPhaseFilter('ALL')}
              className={`shrink-0 px-3 py-1 rounded-xl text-[11px] font-semibold border transition-colors ${
                selectedPhaseFilter === 'ALL'
                  ? 'bg-[#f95700]/20 border-[#f95700] text-[#f95700]'
                  : 'bg-[#202121] border-[#3d3e3e] text-gray-300 hover:text-white'
              }`}
            >
              Semua ({photos.length})
            </button>
            {phaseGroups.map((group) => (
              <button
                key={group.phaseName}
                type="button"
                onClick={() => setSelectedPhaseFilter(group.phaseName)}
                className={`shrink-0 px-3 py-1 rounded-xl text-[11px] font-semibold border transition-colors max-w-[220px] truncate ${
                  selectedPhaseFilter === group.phaseName
                    ? 'bg-[#f95700]/20 border-[#f95700] text-[#f95700]'
                    : 'bg-[#202121] border-[#3d3e3e] text-gray-300 hover:text-white'
                }`}
              >
                {group.phaseName} ({group.items.length})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Comparison View */}
      {viewMode === 'comparison' && beforeAfterPhotos.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {beforeAfterPhotos.map((photo) => (
            <div
              key={photo.id}
              className="bg-[#282929] border border-[#444545] rounded-3xl p-5 shadow-lg space-y-3"
            >
              <div className="flex items-center justify-between border-b border-[#3d3e3e] pb-2 gap-2">
                <h4 className="text-sm font-bold text-white">{photo.title}</h4>
                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-xs text-gray-400">
                    {photo.date} • {photo.time}
                  </span>
                  {currentRole === 'pengawas' && onDeletePhoto && (
                    confirmDeleteId === photo.id ? (
                      <div className="flex items-center space-x-1.5">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => handleConfirmDelete(photo.id)}
                          className="text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white px-2 py-1 rounded-lg"
                        >
                          {isDeleting ? '...' : 'Ya, Hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[10px] text-gray-400 hover:text-white px-1.5 py-1"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(photo.id)}
                        className="flex items-center space-x-1 text-[11px] font-semibold text-red-400 hover:text-red-300 px-2 py-1 rounded-lg bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )
                  )}
                </div>
              </div>
              <BeforeAfterSlider
                beforeImage={photo.beforeImageUrl!}
                afterImage={photo.imageUrl}
              />
              <p className="text-xs text-gray-300">{photo.description}</p>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {viewMode !== 'comparison' && photos.length === 0 && (
        <div className="bg-[#282929] border border-[#444545] rounded-3xl p-12 text-center text-xs text-gray-400">
          <ImageIcon className="w-8 h-8 text-gray-400 mx-auto mb-2" />
          <p>[belum ada foto]</p>
          {currentRole === 'pengawas' && (
            <button
              type="button"
              onClick={onOpenUploadModal}
              className="mt-3 text-xs text-[#f95700] font-bold hover:underline"
            >
              + Unggah Foto Pertama
            </button>
          )}
        </div>
      )}

      {/* Grouped View (Default) */}
      {viewMode === 'grouped' && filteredGroups.length > 0 && (
        <div className="space-y-4">
          {filteredGroups.map((group) => (
            <section
              key={group.phaseName}
              className="bg-[#282929]/70 border border-[#3d3e3e] rounded-3xl p-4 sm:p-5 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#3d3e3e]">
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#f95700] shrink-0" />
                  <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                    {group.phaseName}
                  </h4>
                </div>
                <div className="flex items-center space-x-2 shrink-0">
                  {typeof group.progressPercent === 'number' && (
                    <span className="text-[10px] font-bold bg-[#202121] border border-[#3d3e3e] text-gray-200 px-2 py-0.5 rounded-lg">
                      Progres {group.progressPercent}%
                    </span>
                  )}
                  <span className="text-[10px] font-bold bg-[#f95700]/15 border border-[#f95700]/30 text-[#f95700] px-2.5 py-0.5 rounded-lg">
                    {group.items.length} Foto
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {group.items.map((photo) => renderPhotoCard(photo, false))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Flat Latest Grid View */}
      {viewMode === 'latest' && filteredPhotos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredPhotos.map((photo) => renderPhotoCard(photo, true))}
        </div>
      )}

      {/* Modal Preview Lightbox */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => {
            setEditingPhotoId(null);
            setSelectedPhoto(null);
          }}
        >
          <div
            className="w-full max-w-4xl bg-[#282929] border border-[#444545] rounded-2xl overflow-hidden flex flex-col max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 bg-[#202121] border-b border-[#3d3e3e] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-white truncate">{selectedPhoto.title}</h4>
                <p className="text-[10px] text-gray-400 truncate">
                  {selectedPhoto.phaseName}
                  {filteredPhotos.length > 1 && selectedIndex >= 0
                    ? ` • Foto ${selectedIndex + 1} dari ${filteredPhotos.length}`
                    : ''}
                </p>
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                {currentRole === 'pengawas' &&
                  onUpdatePhoto &&
                  editingPhotoId !== selectedPhoto.id && (
                    <button
                      type="button"
                      onClick={() => handleStartEdit(selectedPhoto)}
                      className="flex items-center space-x-1 text-[11px] font-semibold text-gray-200 hover:text-white px-2.5 py-1 rounded-lg bg-[#282929] border border-[#3d3e3e]"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#f95700]" />
                      <span>Koreksi</span>
                    </button>
                  )}
                {currentRole === 'pengawas' &&
                  onDeletePhoto &&
                  (confirmDeleteId === selectedPhoto.id ? (
                    <div className="flex items-center space-x-1.5">
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleConfirmDelete(selectedPhoto.id)}
                        className="text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white px-2.5 py-1 rounded-lg"
                      >
                        {isDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[10px] text-gray-400 hover:text-white px-1.5 py-1"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(selectedPhoto.id)}
                      className="flex items-center space-x-1 text-[11px] font-semibold text-red-400 hover:text-red-300 px-2.5 py-1 rounded-lg bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Hapus Foto</span>
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => {
                    setEditingPhotoId(null);
                    setSelectedPhoto(null);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-3 overflow-y-auto">
              <div className="relative flex items-center justify-center bg-black rounded-xl overflow-hidden">
                <img
                  src={selectedPhoto.imageUrl}
                  alt={selectedPhoto.title}
                  className="w-full max-h-[55vh] object-contain"
                />

                {filteredPhotos.length > 1 && editingPhotoId !== selectedPhoto.id && (
                  <>
                    <button
                      type="button"
                      disabled={selectedIndex <= 0}
                      onClick={() =>
                        selectedIndex > 0 && setSelectedPhoto(filteredPhotos[selectedIndex - 1])
                      }
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/70 hover:bg-black text-white disabled:opacity-25 transition-opacity"
                      title="Foto sebelumnya"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedIndex < 0 || selectedIndex >= filteredPhotos.length - 1}
                      onClick={() =>
                        selectedIndex >= 0 &&
                        selectedIndex < filteredPhotos.length - 1 &&
                        setSelectedPhoto(filteredPhotos[selectedIndex + 1])
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/70 hover:bg-black text-white disabled:opacity-25 transition-opacity"
                      title="Foto berikutnya"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              {editingPhotoId === selectedPhoto.id ? (
                <div className="mt-3 space-y-2 text-xs">
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Judul foto..."
                    className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2.5 py-1.5 text-white"
                  />
                  {milestones.length > 0 && (
                    <select
                      value={editPhase}
                      onChange={(e) => setEditPhase(e.target.value)}
                      className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2.5 py-1.5 text-white"
                    >
                      {milestones.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-gray-400 mb-0.5">Tanggal</label>
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-400 mb-0.5">Waktu (WIB)</label>
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg px-2.5 py-1.5 text-white"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Catatan / deskripsi..."
                    className="w-full bg-[#202121] border border-[#3d3e3e] rounded-lg p-2 text-white resize-none"
                  />
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setEditingPhotoId(null)}
                      className="px-3 py-1.5 text-gray-400 hover:text-white"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isSavingEdit}
                      onClick={() => handleSaveEdit(selectedPhoto.id)}
                      className="flex items-center space-x-1 bg-[#f95700] text-white px-3.5 py-1.5 rounded-lg font-bold"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isSavingEdit ? 'Menyimpan...' : 'Simpan Koreksi'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-xs text-gray-300 mt-3">{selectedPhoto.description}</p>
                  <p className="text-[11px] text-gray-400 mt-1">
                    {selectedPhoto.date} • {selectedPhoto.time}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
