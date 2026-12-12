import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { jsPDF } from 'jspdf';
import { QRCodeCanvas } from 'qrcode.react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  fetchEventDetail,
  regenerateQrRevision,
  updateEventLifecycle,
} from '@/api/client';
import type { EventLifecycleStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { OrganiserShell } from '@/components/layout/OrganiserShell';
import {
  Button,
  ConfirmDialog,
  PageSkeleton,
  SectionHeader,
  StatusPill,
  useToast,
  type StatusPillVariant,
} from '@/components/ui';
import { getThemeColors } from '@/utils/themeColors';

const STATUS_PILL_MAP: Record<EventLifecycleStatus, StatusPillVariant> = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  LIVE: 'live',
  CLOSED: 'closed',
  CANCELLED: 'cancelled',
};

export function QrSharePage() {
  const { eventId = 'annual-cultural-fest-2026' } = useParams<{ eventId: string }>();
  const [searchParams] = useSearchParams();
  const justPublished = searchParams.get('published') === '1';
  const { user } = useAuth();
  const isManager = user?.role === 'MANAGER';
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  const [confirmAction, setConfirmAction] = useState<'unpublish' | 'close' | null>(
    null,
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => fetchEventDetail(eventId),
  });

  const colors = getThemeColors();
  const publicPath = `/e/${eventId}`;
  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${publicPath}`
      : publicPath;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    showToast('Link copied');
  };

  const getQrCanvas = (): HTMLCanvasElement | null => {
    return qrWrapperRef.current?.querySelector('canvas') ?? null;
  };

  const handleDownloadPng = () => {
    const canvas = getQrCanvas();
    if (!canvas || !data) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${data.event.id}-qr.png`;
    a.click();
    showToast('QR PNG downloaded');
  };

  const handleDownloadPoster = (format: 'a4' | 'a5') => {
    const canvas = getQrCanvas();
    if (!canvas || !data) return;

    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format,
    });

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = format === 'a4' ? 18 : 14;

    // Background in Alabaster Grey token (bg)
    doc.setFillColor(colors.bg);
    doc.rect(0, 0, pageW, pageH, 'F');

    // Top eyebrow & brand
    doc.setTextColor(colors.ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('SAMAAROH · LIVE EVENT GUIDE', margin, margin + 4);

    // Event title
    doc.setFontSize(format === 'a4' ? 28 : 22);
    const titleLines = doc.splitTextToSize(data.event.name, pageW - margin * 2);
    doc.text(titleLines, margin, margin + 18);

    const afterTitleY = margin + 18 + titleLines.length * (format === 'a4' ? 11 : 9);

    // Dates & venue
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const dateLine =
      data.event.start_date === data.event.end_date
        ? data.event.start_date
        : `${data.event.start_date} – ${data.event.end_date}`;
    doc.text(
      `${dateLine}${data.event.venue_name ? ` · ${data.event.venue_name}` : ''}`,
      margin,
      afterTitleY + 2,
    );

    // Sand card container for QR
    const cardY = afterTitleY + 14;
    const cardW = pageW - margin * 2;
    const cardH = format === 'a4' ? 132 : 98;
    doc.setFillColor(colors.sand);
    doc.roundedRect(margin, cardY, cardW, cardH, 6, 6, 'F');

    const qrSize = format === 'a4' ? 92 : 68;
    const qrX = (pageW - qrSize) / 2;
    const qrY = cardY + (cardH - qrSize) / 2 - 4;
    const qrDataUrl = canvas.toDataURL('image/png');
    doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

    doc.setTextColor(colors.ink);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(format === 'a4' ? 12 : 10);
    doc.text(
      'Scan for live schedule, seats and alerts',
      pageW / 2,
      cardY + cardH - 10,
      { align: 'center' },
    );

    // Footer URL
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(publicUrl, margin, pageH - margin);

    doc.save(`${data.event.id}-poster-${format}.pdf`);
    showToast(`${format.toUpperCase()} poster downloaded`);
  };

  const handleRegenerateQr = async () => {
    await regenerateQrRevision(eventId);
    await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    showToast('QR image refreshed');
  };

  const handleLifecycleConfirm = async () => {
    if (!confirmAction) return;
    const nextStatus = confirmAction === 'unpublish' ? 'DRAFT' : 'CLOSED';
    await updateEventLifecycle(eventId, nextStatus);
    setConfirmAction(null);
    await queryClient.invalidateQueries({ queryKey: ['event-detail', eventId] });
    await queryClient.invalidateQueries({ queryKey: ['dashboard-events'] });
    await queryClient.invalidateQueries({ queryKey: ['event-status', eventId] });
    showToast(
      nextStatus === 'DRAFT' ? 'Event moved back to draft' : 'Event closed',
    );
  };

  return (
    <OrganiserShell
      eventId={eventId}
      breadcrumb={['Dashboard', data?.event.name ?? eventId, 'QR & Share']}
      rightAction={
        <Link
          to={`/e/${eventId}`}
          className="min-h-touch inline-flex items-center text-caption font-medium text-ink hover:opacity-70"
        >
          Open public guide
        </Link>
      }
    >
      {isLoading ? (
        <PageSkeleton />
      ) : isError || !data ? (
        <div className="py-8">
          <p className="type-eyebrow text-ink-45">ERROR</p>
          <p className="mt-2 text-body text-ink-60">Could not load event QR.</p>
          <Button variant="primary" className="mt-4" onClick={() => void refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {justPublished && (
            <div
              role="status"
              className="bg-sand rounded-lg p-4 border border-ink flex items-center justify-between gap-4"
            >
              <div>
                <p className="type-eyebrow text-ink-45">EVENT PUBLISHED</p>
                <p className="mt-0.5 text-body text-ink">
                  Your public event guide is live. Print or share the QR below for attendees.
                </p>
              </div>
              <StatusPill variant={STATUS_PILL_MAP[data.event.status]} />
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-8 items-start">
            <section aria-labelledby="qr-heading">
              <SectionHeader
                eyebrow="01 / SHARE & PRINT"
                title="QR and share"
                titleId="qr-heading"
                rightSlot={<StatusPill variant={STATUS_PILL_MAP[data.event.status]} />}
              />

              <div className="bg-sand rounded-lg p-6 md:p-8 border border-ink-25 flex flex-col items-center text-center gap-5">
                <div
                  ref={qrWrapperRef}
                  className="p-4 rounded-lg bg-sand border border-ink-25"
                >
                  <QRCodeCanvas
                    key={data.event.qr_revision}
                    value={publicUrl}
                    size={220}
                    bgColor={colors.sand}
                    fgColor={colors.ink}
                    level="M"
                    marginSize={2 + ((data.event.qr_revision || 1) % 2)}
                  />
                </div>

                <div className="w-full max-w-[440px] flex flex-col gap-2">
                  <p className="text-caption text-ink-60">
                    Scan for live schedule, seats and alerts
                  </p>
                  <div className="flex items-center gap-2 bg-bg rounded-md border border-ink-25 p-1.5 pl-3">
                    <span className="text-caption text-ink truncate flex-1 text-left">
                      {publicUrl}
                    </span>
                    <Button
                      variant="primary"
                      className="h-9 min-h-touch px-4"
                      onClick={() => void handleCopyLink()}
                    >
                      Copy
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <Button variant="surface" onClick={handleDownloadPng}>
                    Download PNG
                  </Button>
                  <Button
                    variant="surface"
                    onClick={() => handleDownloadPoster('a4')}
                  >
                    Poster PDF (A4)
                  </Button>
                  <Button
                    variant="surface"
                    onClick={() => handleDownloadPoster('a5')}
                  >
                    Poster PDF (A5)
                  </Button>
                </div>
              </div>

              {isManager && (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button variant="ghost" onClick={() => void handleRegenerateQr()}>
                    Regenerate QR image
                  </Button>
                  {data.event.status !== 'DRAFT' && (
                    <Button
                      variant="ghost"
                      className="border-ink"
                      onClick={() => setConfirmAction('unpublish')}
                    >
                      Unpublish
                    </Button>
                  )}
                  {data.event.status !== 'CLOSED' && (
                    <Button
                      variant="ghost"
                      className="border-ink"
                      onClick={() => setConfirmAction('close')}
                    >
                      Close event
                    </Button>
                  )}
                </div>
              )}
            </section>

            <section aria-labelledby="preview-heading">
              <SectionHeader
                eyebrow="02 / ATTENDEE VIEW"
                title="Phone preview"
                titleId="preview-heading"
              />
              <div className="bg-sand rounded-lg p-4 border border-ink-25 flex justify-center">
                <div className="w-full max-w-[390px] rounded-lg border border-ink bg-bg overflow-hidden">
                  <div className="px-3 py-2 border-b border-ink-15 flex items-center justify-between">
                    <span className="type-eyebrow text-ink-45">PUBLIC PREVIEW</span>
                    <span className="text-caption text-ink-60 truncate max-w-[180px]">
                      {publicPath}
                    </span>
                  </div>
                  <iframe
                    title="Public event page mobile preview"
                    src={`${publicPath}?preview=1`}
                    className="w-full h-[540px] border-0 bg-bg"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmAction !== null}
        eyebrow={confirmAction === 'unpublish' ? 'UNPUBLISH EVENT' : 'CLOSE EVENT'}
        title={
          confirmAction === 'unpublish'
            ? 'Move this event back to draft?'
            : 'Close this event?'
        }
        description={
          confirmAction === 'unpublish'
            ? 'Attendees opening the QR link will see a "Not published" notice until you publish again.'
            : 'The public guide will switch to a read-only summary and live controls will lock.'
        }
        confirmLabel={confirmAction === 'unpublish' ? 'Unpublish' : 'Close event'}
        onConfirm={() => void handleLifecycleConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </OrganiserShell>
  );
}
