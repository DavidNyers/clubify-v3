import { useState } from 'react';
import {
  Check,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { formatEur, localizeClubifyPhrase } from '@clubify/shared';
import { getStoredReferral } from '../lib/api';
import { useApp } from '../lib/context';
import { hapticTap } from '../lib/native';

export type CheckoutPaymentMethod = 'wallet' | 'card' | 'eps' | 'klarna';

interface CheckoutModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  itemLabel: string;
  quantity: number;
  totalCents: number;
  isSubmitting: boolean;
  onConfirm: (opts: { paymentMethod: CheckoutPaymentMethod; referralCode: string }) => void;
}

const PAYMENT_METHODS: Array<{
  id: CheckoutPaymentMethod;
  label: string;
  sub: string;
  icon: typeof CreditCard;
}> = [
  { id: 'wallet', label: 'Apple Pay / Google Pay', sub: '1-Tap Express', icon: Smartphone },
  { id: 'card', label: 'Kredit- oder Debitkarte', sub: 'Visa · Mastercard · Amex', icon: CreditCard },
  { id: 'eps', label: 'EPS-Überweisung', sub: 'Österreichische Banken', icon: Landmark },
  { id: 'klarna', label: 'Klarna', sub: 'Sofort oder später zahlen', icon: Sparkles },
];

export function CheckoutModal({
  open,
  onClose,
  title,
  subtitle,
  itemLabel,
  quantity,
  totalCents,
  isSubmitting,
  onConfirm,
}: CheckoutModalProps) {
  const { locale, language } = useApp();
  const L = (s: string) => localizeClubifyPhrase(s, language);

  const [method, setMethod] = useState<CheckoutPaymentMethod>('wallet');
  const [referralCode, setReferralCode] = useState(() => getStoredReferral() || '');
  const [acceptedTerms, setAcceptedTerms] = useState(true);

  if (!open) return null;

  const isFree = totalCents === 0;
  const vatCents = Math.round(totalCents - totalCents / 1.2);

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center sm:p-4">
      <button
        type="button"
        aria-label={L('Schließen')}
        onClick={onClose}
        disabled={isSubmitting}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm cursor-pointer"
      />

      <div className="relative z-10 w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#0D0D16] border border-black/10 dark:border-white/12 shadow-2xl overflow-hidden pb-[var(--safe-bottom)] sm:pb-0">
        {/* Header */}
        <div className="px-5 py-4 border-b border-black/8 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-violet-600/15 border border-violet-500/25 flex items-center justify-center text-violet-500 dark:text-violet-300">
              <Lock className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold font-display text-zinc-950 dark:text-white">
                {L('Kasse & Zahlung')}
              </h2>
              <p className="text-[11px] text-zinc-500">{L('Sofortiger QR-Code & PDF')}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={L('Schließen')}
            className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/[0.07] flex items-center justify-center text-zinc-500 dark:text-zinc-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Order Summary */}
          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/[0.08] p-4 space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              {L('Bestellübersicht')}
            </div>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-sm text-zinc-950 dark:text-white truncate">{title}</div>
                <div className="text-xs text-zinc-500 truncate">{subtitle}</div>
                <div className="text-xs font-medium text-violet-500 dark:text-violet-300 mt-1">
                  {quantity}× {itemLabel}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-lg font-bold font-display text-zinc-950 dark:text-white">
                  {isFree ? '€ 0,00' : formatEur(totalCents, locale)}
                </div>
                {!isFree && (
                  <div className="text-[10px] text-zinc-500">
                    {L('inkl. 20 % USt.')} ({formatEur(vatCents, locale)})
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method Picker */}
          {!isFree && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                {L('Zahlungsart wählen')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((pm) => {
                  const Icon = pm.icon;
                  const active = method === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => {
                        hapticTap('light');
                        setMethod(pm.id);
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                        active
                          ? 'border-violet-500 bg-violet-600/12 shadow-sm shadow-violet-600/15'
                          : 'border-black/8 dark:border-white/[0.08] hover:border-violet-500/40'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-violet-600 text-white'
                            : 'bg-black/[0.05] dark:bg-white/[0.06] text-zinc-500 dark:text-zinc-300'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-zinc-950 dark:text-white truncate">
                          {L(pm.label)}
                        </div>
                        <div className="text-[10px] text-zinc-500 truncate">{pm.sub}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-violet-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Referral / Promo Code */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-violet-400" />
              {L('Empfehlungscode (optional)')}
            </label>
            <input
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
              placeholder="z.B. ELENA99"
              className="w-full h-10 px-3.5 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/10 dark:border-white/[0.1] text-xs font-mono uppercase outline-none focus:border-violet-500"
            />
          </div>

          {/* Terms */}
          <label className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(e) => setAcceptedTerms(e.target.checked)}
              className="mt-0.5 rounded accent-violet-600 cursor-pointer"
            />
            <span>{L('Ich akzeptiere die AGB & Stornobedingungen.')}</span>
          </label>
        </div>

        {/* Footer CTA */}
        <div className="p-4 sm:p-5 border-t border-black/8 dark:border-white/[0.08] bg-white/95 dark:bg-[#0D0D16]/95 space-y-2 shrink-0">
          <button
            type="button"
            disabled={!acceptedTerms || isSubmitting}
            onClick={() => onConfirm({ paymentMethod: method, referralCode: referralCode.trim() })}
            className="w-full h-12 rounded-2xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{L('Zahlung wird autorisiert...')}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isFree
                    ? L('Kostenlos reservieren')
                    : `${L('Jetzt kostenpflichtig bezahlen')} · ${formatEur(totalCents, locale)}`}
                </span>
              </>
            )}
          </button>

          {!isFree && (
            <p className="text-[10px] text-center text-zinc-500">
              {L('Test-Checkout aktiv (kein echtes Geld abgebucht)')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
