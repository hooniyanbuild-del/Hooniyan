import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Upload,
  Camera,
  Check,
  RefreshCw,
  Plus,
  Images,
} from 'lucide-react';
import { Milestone, SitePhoto } from '../types/project';
import {
  compressImageFile,
  compressVideoFrame,
  estimateDataUrlKb,
} from '../utils/imageCompression';
import {
  calculateMilestoneContribution,
  calculateTotalProgress,
  getSpkMonthBucket,
} from '../utils/progressSync';
import {
  formatDateInputToDisplay,
  formatTimeInputToDisplay,
  getCurrentLocalDateInput,
  getCurrentLocalTimeInput,
} from '../utils/photoDateTime';
import { extractPhotoDateTime } from '../utils/photoExif';

export interface PhotoMilestoneUpdate {
  milestoneId: string;
  milestoneName: string;
  progressPercent: number;
}

interface DraftPhotoItem {
  localId: string;
  imageUrl: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  dateTimeSource: 'now' | 'exif' | 'filename' | 'file' | 'manual';
}

interface PhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestones: Milestone[];
  supervisorName: string;
  onSavePhotos: (
    photos: SitePhoto[],
    milestoneUpdate?: PhotoMilestoneUpdate
  ) => Promise<void> | void;
}

const MAX_PHOTOS_PER_BATCH = 10;

export const PhotoUploadModal: React.FC<PhotoUploadModalProps> = ({
  isOpen,
  onClose,
  milestones,
  supervisorName,
  onSavePhotos,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMilestoneId, setSelectedMilestoneId] = useState(milestones[0]?.id || '');
  const [milestonePercent, setMilestonePercent] = useState<number>(
    milestones[0]?.progressPercent ?? 0
  );
  const [draftPhotos, setDraftPhotos] = useState<DraftPhotoItem[]>([]);
  const [beforePreview, setBeforePreview] = useState<string>('');
  const [showBeforeSection, setShowBeforeSection] = useState(false);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [batchWarning, setBatchWarning] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Live camera capture state
  const [cameraTarget, setCameraTarget] = useState<'after' | 'before' | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string>('');
  const [isCameraReady, setIsCameraReady] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const nativeCamInputRef = useRef<HTMLInputElement>(null);
  const beforeFileInputRef = useRef<HTMLInputElement>(null);
  const beforeNativeCamInputRef = useRef<HTMLInputElement>(null);
  const dragCounterRef = useRef(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraReady(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setCameraTarget(null);
      setCameraError('');
      setBatchWarning('');
      setShowBeforeSection(false);
      setIsDraggingOver(false);
      dragCounterRef.current = 0;
    }
    return () => {
      stopCameraStream();
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && milestones.length > 0) {
      const exists = milestones.some((m) => m.id === selectedMilestoneId);
      if (!exists) {
        const current =
          milestones.find((m) => m.progressPercent < 100) || milestones[0];
        setSelectedMilestoneId(current.id);
        setMilestonePercent(current.progressPercent);
      }
    }
  }, [isOpen, milestones, selectedMilestoneId]);

  useEffect(() => {
    if (!cameraTarget || !isOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    const startCamera = async () => {
      stopCameraStream();
      setCameraError('');
      setIsCameraReady(false);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Kamera langsung tidak didukung browser ini. Gunakan tombol Kamera Perangkat atau Upload File.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setIsCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Izin kamera ditolak atau kamera tidak ditemukan. Anda dapat menggunakan Kamera Bawaan HP atau Upload dari Perangkat.'
          );
        }
      }
    };

    startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraTarget, facingMode, isOpen]);

  if (!isOpen) return null;

  const processAfterFiles = async (selectedFiles: File[]) => {
    const imageFiles = selectedFiles.filter(
      (f) =>
        f.type.startsWith('image/') ||
        /\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(f.name)
    );

    if (imageFiles.length === 0) {
      if (selectedFiles.length > 0) {
        setBatchWarning('Hanya file gambar (JPG, PNG, WEBP, HEIC) yang dapat diunggah.');
      }
      return;
    }

    const remainingSlots = MAX_PHOTOS_PER_BATCH - draftPhotos.length;
    if (remainingSlots <= 0) {
      setBatchWarning(`Maksimal ${MAX_PHOTOS_PER_BATCH} foto per sekali unggah.`);
      return;
    }

    const filesToProcess = imageFiles.slice(0, remainingSlots);
    if (imageFiles.length > remainingSlots) {
      setBatchWarning(
        `Hanya ${remainingSlots} foto ditambahkan (maksimal ${MAX_PHOTOS_PER_BATCH} foto per unggahan).`
      );
    } else {
      setBatchWarning('');
    }

    setIsProcessingFiles(true);
    try {
      const processed = await Promise.all(
        filesToProcess.map(async (file, idx) => {
          const [compressed, extracted] = await Promise.all([
            compressImageFile(file),
            extractPhotoDateTime(file),
          ]);
          return {
            localId: `draft-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
            imageUrl: compressed,
            date: extracted?.date || getCurrentLocalDateInput(),
            time: extracted?.time || getCurrentLocalTimeInput(),
            dateTimeSource: extracted?.source || 'now',
          } satisfies DraftPhotoItem;
        })
      );

      setDraftPhotos((prev) => [...prev, ...processed]);
    } catch (error) {
      console.error('Failed to process images:', error);
    } finally {
      setIsProcessingFiles(false);
    }
  };

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'after' | 'before'
  ) => {
    const selectedFiles: File[] = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (selectedFiles.length === 0) return;

    if (target === 'before') {
      try {
        const compressed = await compressImageFile(selectedFiles[0]);
        setBeforePreview(compressed);
      } catch (error) {
        console.error('Failed to process before image:', error);
      }
      return;
    }

    await processAfterFiles(selectedFiles);
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOver(true);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
    if (dragCounterRef.current === 0) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDraggingOver(false);

    const droppedFiles = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
    if (droppedFiles.length > 0) {
      await processAfterFiles(droppedFiles);
    }
  };

  const handleCapturePhoto = () => {
    if (!videoRef.current || !cameraTarget) return;
    const captured = compressVideoFrame(videoRef.current);
    if (captured) {
      if (cameraTarget === 'after') {
        if (draftPhotos.length >= MAX_PHOTOS_PER_BATCH) {
          setBatchWarning(`Maksimal ${MAX_PHOTOS_PER_BATCH} foto per sekali unggah.`);
        } else {
          setDraftPhotos((prev) => [
            ...prev,
            {
              localId: `cam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              imageUrl: captured,
              date: getCurrentLocalDateInput(),
              time: getCurrentLocalTimeInput(),
              dateTimeSource: 'now',
            },
          ]);
          setBatchWarning('');
        }
      } else {
        setBeforePreview(captured);
      }
    }
    stopCameraStream();
    setCameraTarget(null);
  };

  const handleUpdateDraftField = (
    localId: string,
    field: 'date' | 'time',
    value: string
  ) => {
    setDraftPhotos((prev) =>
      prev.map((item) =>
        item.localId === localId
          ? { ...item, [field]: value, dateTimeSource: 'manual' }
          : item
      )
    );
  };

  const handleRemoveDraftPhoto = (localId: string) => {
    setDraftPhotos((prev) => prev.filter((item) => item.localId !== localId));
    setBatchWarning('');
  };

  const selectedMilestone =
    milestones.find((m) => m.id === selectedMilestoneId) || milestones[0];
  const currentTotalProgress = calculateTotalProgress(milestones);
  const projectedTotalProgress = selectedMilestone
    ? calculateTotalProgress(
        milestones.map((m) =>
          m.id === selectedMilestone.id ? { ...m, progressPercent: milestonePercent } : m
        )
      )
    : currentTotalProgress;

  const handleSelectMilestone = (id: string) => {
    setSelectedMilestoneId(id);
    const found = milestones.find((m) => m.id === id);
    if (found) {
      setMilestonePercent(found.progressPercent);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    const nextDefault = milestones.find((m) => m.progressPercent < 100) || milestones[0];
    setSelectedMilestoneId(nextDefault?.id || '');
    setMilestonePercent(nextDefault?.progressPercent ?? 0);
    setDraftPhotos([]);
    setBeforePreview('');
    setShowBeforeSection(false);
    setBatchWarning('');
    setCameraTarget(null);
    setCameraError('');
  };

  const handleClose = () => {
    stopCameraStream();
    setCameraTarget(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (draftPhotos.length === 0 || isSubmitting || isProcessingFiles) return;

    setIsSubmitting(true);
    const activePhaseName = selectedMilestone?.name || '[belum diisi]';
    const baseTimestamp = Date.now();
    const baseTitle = title.trim() || '[belum diisi]';
    const baseDesc = description.trim() || '[belum diisi]';

    const newPhotos: SitePhoto[] = draftPhotos.map((draft, idx) => ({
      id: draftPhotos.length === 1 ? `p-${baseTimestamp}` : `p-${baseTimestamp}-${idx + 1}`,
      title: baseTitle,
      description: baseDesc,
      imageUrl: draft.imageUrl,
      beforeImageUrl: idx === 0 && beforePreview ? beforePreview : undefined,
      date: formatDateInputToDisplay(draft.date),
      time: formatTimeInputToDisplay(draft.time),
      phaseName: activePhaseName,
      category: activePhaseName,
      supervisorName: supervisorName || '[belum diisi]',
      weather: '[belum diisi]',
      isMilestoneProof: true,
    }));

    const milestoneUpdate: PhotoMilestoneUpdate | undefined =
      selectedMilestone && milestonePercent !== selectedMilestone.progressPercent
        ? {
            milestoneId: selectedMilestone.id,
            milestoneName: selectedMilestone.name,
            progressPercent: milestonePercent,
          }
        : undefined;

    try {
      await onSavePhotos(newPhotos, milestoneUpdate);
      resetForm();
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm">
      <div
        className="w-full max-w-xl bg-[#282929] border border-[#444545] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-[#202121] border-b border-[#3d3e3e] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Camera className="w-5 h-5 text-[#f95700]" />
            <div>
              <h3 className="text-sm font-bold text-white">Unggah Foto Berkala Lapangan</h3>
              <p className="text-[10px] text-gray-400">
                Bisa pilih hingga {MAX_PHOTOS_PER_BATCH} foto sekaligus per progres
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Camera Viewfinder Overlay */}
        {cameraTarget ? (
          <div className="p-4 space-y-3 text-xs overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">
                {cameraTarget === 'after'
                  ? 'Ambil Foto Lapangan Terkini'
                  : 'Ambil Foto Kondisi Sebelum'}
              </span>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setCameraTarget(null);
                }}
                className="text-gray-400 hover:text-white font-semibold"
              >
                Kembali
              </button>
            </div>

            {cameraError ? (
              <div className="bg-[#202121] border border-[#3d3e3e] rounded-2xl p-5 text-center space-y-3">
                <p className="text-amber-300 leading-relaxed">{cameraError}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const targetRef =
                        cameraTarget === 'after' ? nativeCamInputRef : beforeNativeCamInputRef;
                      stopCameraStream();
                      setCameraTarget(null);
                      targetRef.current?.click();
                    }}
                    className="bg-[#f95700] hover:bg-[#e04e00] text-white font-bold px-3.5 py-2 rounded-xl flex items-center space-x-1.5"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Kamera Bawaan HP</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const targetRef =
                        cameraTarget === 'after' ? fileInputRef : beforeFileInputRef;
                      stopCameraStream();
                      setCameraTarget(null);
                      targetRef.current?.click();
                    }}
                    className="bg-[#333434] hover:bg-[#3d3e3e] border border-[#484949] text-white font-semibold px-3.5 py-2 rounded-xl flex items-center space-x-1.5"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Pilih dari Perangkat</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-black border border-[#3d3e3e] aspect-4/3 flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {!isCameraReady && (
                    <span className="absolute text-gray-300 text-xs">Membuka kamera...</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
                    }
                    className="flex items-center space-x-1.5 bg-[#202121] hover:bg-[#333434] border border-[#3d3e3e] text-gray-200 px-3 py-2.5 rounded-xl font-semibold"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Putar Kamera</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isCameraReady}
                    onClick={handleCapturePhoto}
                    className="flex-1 bg-[#f95700] hover:bg-[#e04e00] disabled:opacity-40 text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-1.5 shadow-lg shadow-[#f95700]/25"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ambil Foto</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="relative p-4 sm:p-5 overflow-y-auto space-y-4 text-xs"
          >
            {isDraggingOver && (
              <div className="fixed sm:absolute inset-0 z-30 bg-[#202121]/90 backdrop-blur-xs border-2 border-dashed border-[#f95700] rounded-3xl flex flex-col items-center justify-center p-6 text-center pointer-events-none">
                <Upload className="w-10 h-10 text-[#f95700] mb-2 animate-bounce" />
                <p className="text-sm font-bold text-white">Lepaskan foto di sini</p>
                <p className="text-[11px] text-gray-300 mt-1">
                  Bisa langsung seret banyak foto sekaligus (maks. {MAX_PHOTOS_PER_BATCH} foto)
                </p>
              </div>
            )}

            {/* Hidden file inputs (sr-only ensures reliable multi-select on mobile & desktop) */}
            <input
              id="multi-photo-input"
              type="file"
              ref={fileInputRef}
              onChange={(e) => handleFileChange(e, 'after')}
              accept="image/*"
              multiple
              className="sr-only"
            />
            <input
              id="native-cam-input"
              type="file"
              ref={nativeCamInputRef}
              onChange={(e) => handleFileChange(e, 'after')}
              accept="image/*"
              capture="environment"
              className="sr-only"
            />
            <input
              type="file"
              ref={beforeFileInputRef}
              onChange={(e) => handleFileChange(e, 'before')}
              accept="image/*"
              className="sr-only"
            />
            <input
              type="file"
              ref={beforeNativeCamInputRef}
              onChange={(e) => handleFileChange(e, 'before')}
              accept="image/*"
              capture="environment"
              className="sr-only"
            />

            {/* Tahapan Pekerjaan + Progress */}
            <div>
              <label className="block text-gray-300 font-semibold mb-1">
                Tahapan Pekerjaan *
              </label>
              <select
                value={selectedMilestone?.id || ''}
                onChange={(e) => handleSelectMilestone(e.target.value)}
                className="w-full bg-[#202121] border border-[#3d3e3e] rounded-xl px-3 py-2 text-white outline-none focus:border-[#f95700]"
              >
                {milestones.length > 0 ? (
                  ([1, 2, 3, 4] as const).map((monthNum) => {
                    const groupItems = milestones.filter(
                      (m) => getSpkMonthBucket(m).month === monthNum
                    );
                    if (groupItems.length === 0) return null;
                    const { label, period } = getSpkMonthBucket(groupItems[0]);
                    return (
                      <optgroup key={monthNum} label={`${label} (${period})`}>
                        {groupItems.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} (Bobot {m.weight}% • {m.progressPercent}%)
                          </option>
                        ))}
                      </optgroup>
                    );
                  })
                ) : (
                  <option value="">[belum diisi]</option>
                )}
              </select>

              {selectedMilestone && (
                <div className="mt-2.5 bg-[#202121] border border-[#3d3e3e] rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-gray-300">
                      Progres Tahap Ini (Bobot {selectedMilestone.weight}%)
                    </span>
                    <span className="text-xs font-black text-[#f95700]">
                      {milestonePercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={milestonePercent}
                    onChange={(e) => setMilestonePercent(Number(e.target.value))}
                    className="w-full accent-[#f95700]"
                  />
                  <div className="flex items-center justify-between gap-1.5">
                    {[0, 25, 50, 75, 100].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setMilestonePercent(val)}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          milestonePercent === val
                            ? 'bg-[#f95700] border-[#f95700] text-white'
                            : 'bg-[#282929] border-[#3d3e3e] text-gray-300 hover:text-white'
                        }`}
                      >
                        {val}%
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-gray-400 pt-1 border-t border-[#2d2e2e]">
                    <span>
                      Kontribusi tahap:{' '}
                      <strong className="text-gray-200">
                        {calculateMilestoneContribution(selectedMilestone.weight, milestonePercent)}%
                      </strong>{' '}
                      / {selectedMilestone.weight}%
                    </span>
                    <span>
                      Total Proyek:{' '}
                      <strong
                        className={
                          projectedTotalProgress !== currentTotalProgress
                            ? 'text-emerald-400'
                            : 'text-gray-200'
                        }
                      >
                        {projectedTotalProgress}%
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Foto Lapangan Terkini (Multi-foto) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-gray-300 font-semibold flex items-center space-x-1.5">
                  <Images className="w-3.5 h-3.5 text-[#f95700]" />
                  <span>
                    Foto Lapangan Terkini * ({draftPhotos.length}/{MAX_PHOTOS_PER_BATCH})
                  </span>
                </label>
                {draftPhotos.length > 0 && draftPhotos.length < MAX_PHOTOS_PER_BATCH && (
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      onClick={() => setCameraTarget('after')}
                      className="text-[10px] font-semibold bg-[#202121] hover:bg-[#333434] border border-[#3d3e3e] text-gray-200 px-2 py-1 rounded-lg flex items-center space-x-1"
                    >
                      <Camera className="w-3 h-3 text-[#f95700]" />
                      <span>Kamera</span>
                    </button>
                    <label
                      htmlFor="multi-photo-input"
                      className="cursor-pointer text-[10px] font-bold bg-[#f95700]/15 hover:bg-[#f95700]/25 border border-[#f95700]/40 text-[#f95700] px-2 py-1 rounded-lg flex items-center space-x-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tambah Foto</span>
                    </label>
                  </div>
                )}
              </div>

              {batchWarning && (
                <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-1.5 mb-2">
                  {batchWarning}
                </p>
              )}

              {isProcessingFiles && (
                <div className="mb-2 bg-[#202121] border border-[#3d3e3e] rounded-xl px-3 py-2 text-[11px] text-gray-300 text-center">
                  Memproses & membaca tanggal EXIF foto...
                </div>
              )}

              {draftPhotos.length > 0 ? (
                <div className="space-y-2.5">
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-0.5">
                    {draftPhotos.map((draft, idx) => (
                      <div
                        key={draft.localId}
                        className="bg-[#202121] border border-[#3d3e3e] rounded-2xl p-2.5 flex flex-col sm:flex-row gap-2.5"
                      >
                        <div className="relative w-full sm:w-28 h-28 sm:h-20 rounded-xl overflow-hidden bg-black shrink-0 border border-[#2d2e2e]">
                          <img
                            src={draft.imageUrl}
                            alt={`Foto ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                            #{idx + 1}
                          </span>
                          <span className="absolute bottom-1.5 left-1.5 bg-black/75 text-emerald-300 text-[9px] font-semibold px-1.5 py-0.5 rounded">
                            ~{estimateDataUrlKb(draft.imageUrl)} KB
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveDraftPhoto(draft.localId)}
                            className="absolute top-1.5 right-1.5 bg-black/75 hover:bg-red-600 text-white p-1 rounded-lg transition-colors"
                            title="Hapus foto dari daftar"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] text-gray-400 mb-0.5">
                                Tanggal Foto
                              </label>
                              <input
                                type="date"
                                value={draft.date}
                                onChange={(e) =>
                                  handleUpdateDraftField(draft.localId, 'date', e.target.value)
                                }
                                className="w-full bg-[#282929] border border-[#3d3e3e] focus:border-[#f95700] rounded-lg px-2 py-1.5 text-[11px] text-white outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-gray-400 mb-0.5">
                                Waktu (WIB)
                              </label>
                              <input
                                type="time"
                                value={draft.time}
                                onChange={(e) =>
                                  handleUpdateDraftField(draft.localId, 'time', e.target.value)
                                }
                                className="w-full bg-[#282929] border border-[#3d3e3e] focus:border-[#f95700] rounded-lg px-2 py-1.5 text-[11px] text-white outline-none"
                              />
                            </div>
                          </div>

                          <p
                            className={`text-[10px] leading-snug ${
                              draft.dateTimeSource === 'exif' ||
                              draft.dateTimeSource === 'filename'
                                ? 'text-emerald-400'
                                : draft.dateTimeSource === 'file'
                                ? 'text-amber-300'
                                : 'text-gray-400'
                            }`}
                          >
                            {draft.dateTimeSource === 'exif'
                              ? 'Terdeteksi otomatis dari EXIF foto (bisa dikoreksi).'
                              : draft.dateTimeSource === 'filename'
                              ? 'Terdeteksi otomatis dari nama file (bisa dikoreksi).'
                              : draft.dateTimeSource === 'file'
                              ? 'EXIF tidak ada (mis. WhatsApp) — cek tanggal bila perlu koreksi.'
                              : draft.dateTimeSource === 'manual'
                              ? 'Tanggal & waktu disesuaikan manual.'
                              : 'Otomatis waktu saat ini.'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {draftPhotos.length < MAX_PHOTOS_PER_BATCH && (
                    <label
                      htmlFor="multi-photo-input"
                      className="hidden sm:flex items-center justify-center gap-1.5 border border-dashed border-[#3d3e3e] hover:border-[#f95700] rounded-xl py-2 px-3 text-[11px] text-gray-400 hover:text-gray-200 cursor-pointer bg-[#202121]/40 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#f95700]" />
                      <span>Tarik foto tambahan ke area ini atau klik untuk tambah lagi</span>
                    </label>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCameraTarget('after')}
                    className="border-2 border-dashed border-[#3d3e3e] hover:border-[#f95700] rounded-2xl p-4 text-center cursor-pointer bg-[#202121]/60 transition-colors flex flex-col items-center justify-center"
                  >
                    <Camera className="w-6 h-6 text-[#f95700] mb-1.5" />
                    <p className="text-gray-100 font-bold">Kamera</p>
                    <p className="text-gray-400 text-[10px] mt-0.5">
                      Ambil foto langsung
                    </p>
                  </button>

                  <label
                    htmlFor="multi-photo-input"
                    className="border-2 border-dashed border-[#3d3e3e] hover:border-[#f95700] rounded-2xl p-4 text-center cursor-pointer bg-[#202121]/60 transition-colors flex flex-col items-center justify-center"
                  >
                    <Upload className="w-6 h-6 text-[#f95700] mb-1.5" />
                    <p className="text-gray-100 font-bold">Unggah Foto</p>
                    <p className="text-gray-400 text-[10px] mt-0.5">
                      <span className="hidden sm:inline">Tarik & lepas / pilih banyak</span>
                      <span className="sm:hidden">Pilih banyak dari galeri</span>
                    </p>
                  </label>
                </div>
              )}
            </div>

            {/* Optional Before Photo (collapsible for single photo comparison) */}
            {draftPhotos.length <= 1 && (
              <div>
                {beforePreview ? (
                  <div>
                    <label className="block text-gray-300 font-semibold mb-1.5">
                      Foto Kondisi Sebelum (Pembanding)
                    </label>
                    <div className="relative rounded-2xl overflow-hidden border border-[#3d3e3e] h-28 bg-black">
                      <img
                        src={beforePreview}
                        alt="Preview Sebelum"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 left-2 bg-black/75 text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded-lg">
                        Terkompresi ~{estimateDataUrlKb(beforePreview)} KB
                      </span>
                      <button
                        type="button"
                        onClick={() => setBeforePreview('')}
                        className="absolute top-2 right-2 bg-black/70 hover:bg-black text-white p-1.5 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : showBeforeSection ? (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-gray-300 font-semibold">
                        Foto Kondisi Sebelum (Opsional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowBeforeSection(false)}
                        className="text-[10px] text-gray-400 hover:text-white"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setCameraTarget('before')}
                        className="border border-dashed border-[#3d3e3e] hover:border-[#f95700] rounded-xl p-2.5 text-center cursor-pointer bg-[#202121]/40 text-gray-300 hover:text-white flex items-center justify-center space-x-1.5"
                      >
                        <Camera className="w-3.5 h-3.5 text-[#f95700]" />
                        <span>Kamera</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => beforeFileInputRef.current?.click()}
                        className="border border-dashed border-[#3d3e3e] hover:border-[#f95700] rounded-xl p-2.5 text-center cursor-pointer bg-[#202121]/40 text-gray-300 hover:text-white flex items-center justify-center space-x-1.5"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#f95700]" />
                        <span>Unggah</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowBeforeSection(true)}
                    className="text-[11px] font-semibold text-gray-400 hover:text-[#f95700] flex items-center space-x-1 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Foto Kondisi Sebelum (Opsional)</span>
                  </button>
                )}
              </div>
            )}

            <div>
              <label className="block text-gray-300 font-semibold mb-1">
                Judul / Keterangan Foto *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pengecoran Footplat Titik 1-6..."
                className="w-full bg-[#202121] border border-[#3d3e3e] focus:border-[#f95700] rounded-xl px-3 py-2 text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-gray-300 font-semibold mb-1">
                Catatan / Deskripsi
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Deskripsi pengerjaan..."
                className="w-full bg-[#202121] border border-[#3d3e3e] focus:border-[#f95700] rounded-xl p-2.5 text-white resize-none outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end space-x-2 border-t border-[#3d3e3e]">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 text-gray-400 hover:text-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={draftPhotos.length === 0 || isSubmitting || isProcessingFiles}
                className="bg-[#f95700] hover:bg-[#e04e00] disabled:opacity-40 text-white font-bold px-4 py-2 rounded-xl flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>
                  {isSubmitting
                    ? 'Menyimpan...'
                    : draftPhotos.length > 1
                    ? `Simpan ${draftPhotos.length} Foto`
                    : 'Simpan Foto'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
