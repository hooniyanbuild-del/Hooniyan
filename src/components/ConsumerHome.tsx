import React from 'react';
import {
  MessageSquare,
  FileDown,
  Camera,
  HardHat,
  ChevronRight,
  ImageIcon,
  Pencil,
} from 'lucide-react';
import { Project, UserRole, SitePhoto, PaymentTerm } from '../types/project';
import {
  calculateTotalProgress,
  getEffectiveTermThreshold,
  isPaymentTermTargetReached,
} from '../utils/progressSync';

interface ConsumerHomeProps {
  project: Project;
  onNavigateTab: (tab: 'rekap' | 'timeline' | 'galeri' | 'chat') => void;
  onOpenPdf: () => void;
  onOpenUpload: () => void;
  onEditLatestPhoto?: (photoId: string) => void;
  onUpdatePaymentTermStatus?: (termIndex: number, status: PaymentTerm['status']) => Promise<void> | void;
  currentRole: UserRole;
}

export const ConsumerHome: React.FC<ConsumerHomeProps> = ({
  project,
  onNavigateTab,
  onOpenPdf,
  onOpenUpload,
  onEditLatestPhoto,
  onUpdatePaymentTermStatus,
  currentRole,
}) => {
  const latestPhoto: SitePhoto | undefined = project.photos[0];
  const latestWeek = project.weeklyRecords[project.weeklyRecords.length - 1];
  const effectiveProgress =
    project.milestones.length > 0
      ? calculateTotalProgress(project.milestones)
      : project.currentProgress;
  const liveStatus =
    project.weeklyRecords.length > 0
      ? effectiveProgress > project.plannedProgress
        ? 'Ahead'
        : effectiveProgress < project.plannedProgress
        ? 'Delayed'
        : 'On Track'
      : project.status;

  const nextPendingTerm = (project.paymentTerms || []).find(
    (term) => term.status !== 'Lunas' && term.targetBobot > 0
  );
  const nextTermThreshold = nextPendingTerm ? getEffectiveTermThreshold(nextPendingTerm) : 0;
  const remainingToNextTerm = nextPendingTerm
    ? Math.max(0, Number((nextTermThreshold - effectiveProgress).toFixed(2)))
    : 0;

  return (
    <div className="space-y-5 pb-20 sm:pb-8 w-full max-w-[1440px] mx-auto">
      {/* 1. Header Proyek */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-gray-400 font-medium">
            {currentRole === 'pengawas' ? 'Mode Pengawas Lapangan' : 'Selamat datang'}
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
            {currentRole === 'pengawas'
              ? project.supervisorName || '[belum diisi]'
              : project.clientName || '[belum diisi]'}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-400 mt-1">
            <span>{project.title || '[belum diisi]'}</span>
            <span aria-hidden="true">·</span>
            <span>{project.city || '[belum diisi]'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Target selesai {project.targetCompletionDate || '[belum diisi]'}</span>
          </div>
        </div>

        {currentRole === 'pengawas' && (
          <button
            onClick={onOpenUpload}
            className="flex items-center gap-1.5 bg-[#f95700] hover:bg-[#e04e00] text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>+ Foto Baru</span>
          </button>
        )}
      </div>

      {/* 2. Hero Grid 2 Kolom Sejajar (Kiri: Progres & Ringkasan, Kanan: Foto Lapangan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Kolom Kiri */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Kartu Progres Utama */}
          <div className="bg-[#252627] border border-[#353637] rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#f95700]">
                Kemajuan Pembangunan
              </span>
              <span className="text-xs text-gray-400 tabular-nums">
                {project.weeklyRecords.length > 0
                  ? `Minggu ${project.currentWeek} dari ${project.totalWeeks}`
                  : '[belum ada rekap]'}
              </span>
            </div>

            <div className="flex items-baseline gap-2.5 mt-3">
              <span className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight tabular-nums">
                {effectiveProgress}%
              </span>
              <span className="text-sm font-medium text-gray-400">
                Selesai
              </span>
            </div>

            <div className="w-full bg-[#1b1c1d] h-3 rounded-full overflow-hidden border border-[#323334] my-4">
              <div
                className="h-full bg-linear-to-r from-amber-500 to-[#f95700] rounded-full transition-all duration-700"
                style={{ width: `${effectiveProgress}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400 pb-4 border-b border-[#323334]">
              <span>
                Status: <strong className="text-gray-100 font-semibold">{liveStatus || '[belum diisi]'}</strong>
              </span>
              <span className="tabular-nums">
                Target: <strong className="text-gray-200 font-semibold">{project.targetCompletionDate || '[belum diisi]'}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4">
              <button
                onClick={() => onNavigateTab('chat')}
                className="flex items-center justify-center gap-2 bg-[#2d2e30] hover:bg-[#353638] text-gray-100 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold border border-[#3d3e40] transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-[#f95700]" />
                <span>{currentRole === 'pengawas' ? 'Chat Klien' : 'Chat Pengawas'}</span>
              </button>

              <button
                onClick={onOpenPdf}
                className="flex items-center justify-center gap-2 bg-[#f95700] hover:bg-[#e04e00] text-white py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap"
              >
                <FileDown className="w-4 h-4" />
                <span>Unduh Laporan PDF</span>
              </button>
            </div>
          </div>

          {/* Rekap Mingguan & Tahapan Pekerjaan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => onNavigateTab('rekap')}
              className="text-left bg-[#252627] border border-[#353637] hover:border-[#f95700]/60 rounded-2xl p-4.5 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-400">
                    Rekap Mingguan
                  </span>
                  <span className="text-xs text-[#f95700] font-semibold tabular-nums">
                    {project.weeklyRecords.length > 0 ? `W-${project.currentWeek}` : '[belum diisi]'}
                  </span>
                </div>

                {latestWeek ? (
                  <>
                    <div className="flex items-baseline gap-1.5 mt-2">
                      <span className="text-2xl font-bold text-amber-400 tabular-nums">
                        +{latestWeek.actualWeekly}%
                      </span>
                      <span className="text-xs text-gray-400">kemajuan</span>
                    </div>
                    <p className="text-xs text-gray-300 mt-1.5 line-clamp-2 leading-relaxed">
                      {latestWeek.highlight}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-gray-400 my-3">[belum ada rekap mingguan]</p>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-[#323334] flex items-center justify-between text-xs text-[#f95700] font-semibold">
                <span>Buka Rekap Progres</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('timeline')}
              className="text-left bg-[#252627] border border-[#353637] hover:border-[#f95700]/60 rounded-2xl p-4.5 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gray-400">
                    Tahapan Pekerjaan
                  </span>
                  <span className="text-xs font-semibold text-gray-300 tabular-nums">
                    {project.milestones.length} Tahap
                  </span>
                </div>

                {project.milestones.length > 0 ? (
                  <div className="mt-2.5 space-y-1.5 text-xs text-gray-300">
                    {project.milestones.slice(0, 3).map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{m.name}</span>
                        <span className="font-semibold text-white shrink-0 tabular-nums">
                          {m.progressPercent}%
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 my-3">[belum ada tahapan]</p>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-[#323334] flex items-center justify-between text-xs text-[#f95700] font-semibold">
                <span>Lihat Semua Tahapan</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          </div>

          {/* Info Kontraktor / Panel Kerja Cepat Pengawas */}
          {currentRole === 'klien' ? (
            <div className="bg-[#252627] border border-[#353637] rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#2d2e30] border border-[#3a3b3c] flex items-center justify-center text-amber-400 shrink-0">
                  <HardHat className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-white truncate">
                    {project.supervisorName || '[belum diisi]'}
                  </h4>
                  <p className="text-gray-400 text-[11px] truncate">
                    {project.supervisorTitle || 'Penanggung Jawab Kontraktor'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => onNavigateTab('chat')}
                className="bg-[#2d2e30] hover:bg-[#353638] text-[#f95700] border border-[#3d3e40] font-semibold px-3.5 py-2 rounded-xl whitespace-nowrap shrink-0 transition-colors"
              >
                Hubungi
              </button>
            </div>
          ) : (
            <div className="bg-[#252627] border border-[#353637] rounded-2xl p-4.5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#323334] pb-2.5">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-[#f95700]">
                    Aksi Pengawas
                  </span>
                  <h4 className="font-bold text-white text-sm mt-0.5 truncate">
                    Klien: {project.clientName || '[belum diisi]'}
                  </h4>
                  <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                    {project.location || '[belum diisi]'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => onNavigateTab('timeline')}
                  className="bg-[#2d2e30] hover:bg-[#353638] border border-[#3d3e40] text-gray-100 font-semibold py-2 px-2 rounded-xl text-center transition-colors"
                >
                  Update Tahapan
                </button>
                <button
                  onClick={() => onNavigateTab('rekap')}
                  className="bg-[#2d2e30] hover:bg-[#353638] border border-[#3d3e40] text-gray-100 font-semibold py-2 px-2 rounded-xl text-center transition-colors"
                >
                  Input Rekap
                </button>
                <button
                  onClick={onOpenUpload}
                  className="bg-[#f95700]/15 hover:bg-[#f95700]/25 border border-[#f95700]/30 text-[#f95700] font-bold py-2 px-2 rounded-xl text-center transition-colors"
                >
                  Unggah Foto
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Kolom Kanan: Foto Lapangan Terkini */}
        <div className="lg:col-span-7 flex flex-col bg-[#252627] border border-[#353637] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 flex items-center justify-between border-b border-[#323334]">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#f95700]" />
              <h2 className="text-sm font-bold text-white">Foto Lapangan Terkini</h2>
            </div>
            <div className="flex items-center gap-3">
              {currentRole === 'pengawas' && latestPhoto && onEditLatestPhoto && (
                <button
                  type="button"
                  onClick={() => onEditLatestPhoto(latestPhoto.id)}
                  className="flex items-center gap-1 text-xs font-semibold text-gray-200 hover:text-white bg-[#2d2e30] border border-[#3d3e40] px-2.5 py-1 rounded-lg transition-colors"
                  title="Koreksi tanggal, waktu, atau keterangan foto"
                >
                  <Pencil className="w-3 h-3 text-[#f95700]" />
                  <span>Koreksi</span>
                </button>
              )}
              <button
                onClick={() => onNavigateTab('galeri')}
                className="text-xs font-semibold text-[#f95700] hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <span>Lihat Galeri ({project.photos.length})</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {latestPhoto ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div
                onClick={() => onNavigateTab('galeri')}
                className="relative h-64 sm:h-72 lg:h-auto lg:flex-1 lg:min-h-[260px] bg-black cursor-pointer group overflow-hidden"
              >
                <img
                  src={latestPhoto.imageUrl}
                  alt={latestPhoto.title}
                  className="w-full h-full object-cover lg:absolute lg:inset-0 group-hover:scale-[1.02] transition-transform duration-300"
                />
                <div className="absolute inset-x-0 top-0 h-20 bg-linear-to-b from-black/70 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 via-black/45 to-transparent p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-300 mb-1 tabular-nums">
                    <span className="font-semibold text-white">{latestPhoto.phaseName}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {latestPhoto.date} · {latestPhoto.time}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white line-clamp-1">
                    {latestPhoto.title}
                  </h3>
                  {latestPhoto.description && latestPhoto.description !== '[belum diisi]' && (
                    <p className="text-xs text-gray-300 line-clamp-1 mt-0.5">
                      {latestPhoto.description}
                    </p>
                  )}
                </div>
              </div>

              {project.photos.length > 1 && (
                <div
                  onClick={() => onNavigateTab('galeri')}
                  className="p-3 bg-[#1f2021] border-t border-[#323334] grid grid-cols-4 gap-2.5 cursor-pointer"
                >
                  {project.photos.slice(1, 5).map((photo, idx) => {
                    const extraCount = project.photos.length - 5;
                    const isLastWithMore = idx === 3 && extraCount > 0;
                    return (
                      <div
                        key={photo.id}
                        className="relative h-16 sm:h-20 rounded-xl overflow-hidden bg-black border border-[#323334]"
                      >
                        <img
                          src={photo.imageUrl}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                        />
                        {isLastWithMore ? (
                          <div className="absolute inset-0 bg-black/70 flex items-center justify-center text-xs font-bold text-white tabular-nums">
                            +{extraCount} lagi
                          </div>
                        ) : (
                          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-2 py-1 truncate text-[10px] text-gray-200 tabular-nums">
                            {photo.date}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center">
              <ImageIcon className="w-8 h-8 text-gray-500 mb-2" />
              <p className="text-xs text-gray-400 font-medium">[belum ada foto]</p>
              {currentRole === 'pengawas' && (
                <button
                  onClick={onOpenUpload}
                  className="mt-3 text-xs text-[#f95700] font-bold hover:underline"
                >
                  + Unggah Foto Lapangan Pertama
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Jadwal Termin Pembayaran SPK (Pasal 6) — Full Width 4-Column Bar */}
      {project.paymentTerms && project.paymentTerms.length > 0 && (
        <section className="bg-[#252627] border border-[#353637] rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#323334]">
            <div>
              <span className="text-xs font-semibold text-[#f95700]">
                Surat Perjanjian Kerja (Pasal 6)
              </span>
              <h2 className="text-base font-bold text-white mt-0.5">
                Jadwal Termin Pembayaran
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {nextPendingTerm && (
                <span className="text-gray-300 tabular-nums">
                  Acuan berikutnya: <strong className="text-white">{nextPendingTerm.termin}</strong>{' '}
                  {isPaymentTermTargetReached(nextPendingTerm, effectiveProgress, project.milestones) ? (
                    <span className="text-emerald-400 font-semibold">(Siap ditagihkan)</span>
                  ) : (
                    <span className="text-[#f95700] font-semibold">(Kurang {remainingToNextTerm}% lagi)</span>
                  )}
                </span>
              )}
              <span className="text-gray-400">|</span>
              <span className="font-bold text-white tabular-nums">
                Total Kontrak: {project.totalBudgetFormatted}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 pt-4 text-xs">
            {project.paymentTerms.map((term, idx) => {
              const reached = isPaymentTermTargetReached(
                term,
                effectiveProgress,
                project.milestones
              );

              const statusText =
                term.status !== 'Lunas' && reached ? 'Target Bobot Tercapai' : term.status;
              const statusColor =
                term.status === 'Lunas' || reached
                  ? 'text-emerald-400'
                  : term.status === 'Menunggu Progres'
                  ? 'text-amber-400'
                  : 'text-gray-400';

              return (
                <div
                  key={idx}
                  className="bg-[#1f2021] border border-[#323334] rounded-xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-white text-sm">{term.termin}</span>
                      <span className="text-[11px] text-gray-400 font-medium tabular-nums shrink-0">
                        Bobot {term.targetBobot}%
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1.5 leading-relaxed">
                      {term.scope}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#2d2e30] flex items-center justify-between gap-2">
                    <span className="font-bold text-[#f95700] text-sm tabular-nums">
                      {term.nominalFormatted}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[11px] font-semibold ${statusColor}`}>
                        {statusText}
                      </span>
                      {currentRole === 'pengawas' &&
                        onUpdatePaymentTermStatus &&
                        term.targetBobot > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePaymentTermStatus(
                                idx,
                                term.status === 'Lunas' ? 'Menunggu Progres' : 'Lunas'
                              )
                            }
                            className="text-[10px] font-semibold px-2 py-1 rounded-lg bg-[#2a2b2d] hover:bg-[#353638] text-gray-200 border border-[#3d3e40]"
                          >
                            {term.status === 'Lunas' ? 'Batal' : 'Lunas'}
                          </button>
                        )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
