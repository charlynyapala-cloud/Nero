import { useState, type FormEvent } from 'react';
import { type User } from 'firebase/auth';
import {
  CheckCircle2,
  Cpu,
  Disc3,
  Gamepad2,
  MessageCircle,
  Wrench,
} from 'lucide-react';
import type {
  ServiceRequest,
  ServiceRequestType,
  StoreSettings,
} from '../types/store';
import {
  buildServiceRequestMessage,
  buildWhatsAppUrl,
  CONSOLE_HIRE_PACKAGES,
  CONSOLE_MODELS,
  formatPrice,
  REPAIR_ISSUES,
} from '../lib/catalog';
import { createServiceRequest } from '../services/storeService';

interface GamingServicesSectionProps {
  user: User | null;
  settings: StoreSettings;
  onSignIn: () => Promise<User | null>;
}

export function GamingServicesSection({
  user,
  settings,
  onSignIn,
}: GamingServicesSectionProps) {
  const [serviceType, setServiceType] = useState<ServiceRequestType>('repair');
  const [consoleModel, setConsoleModel] = useState(CONSOLE_MODELS[0]);
  const [issueCategory, setIssueCategory] = useState(REPAIR_ISSUES[0]);
  const [description, setDescription] = useState('');
  const [customerName, setCustomerName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState<ServiceRequest | null>(null);

  const selectQuickHire = (pkgTitle: string) => {
    setServiceType('hire');
    setConsoleModel(pkgTitle);
    setIssueCategory('Console Rental');
    setSubmitted(null);
    document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onSignIn();
        if (!activeUser) {
          setSubmitting(false);
          return;
        }
      }
      const created = await createServiceRequest({
        serviceType,
        consoleModel,
        issueCategory,
        description,
        customerName: customerName || activeUser.displayName || 'Customer',
        phone,
        preferredDate,
      });
      setSubmitted(created);
      setDescription('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const draftMessage = buildServiceRequestMessage({
    requestNumber: submitted?.requestNumber ?? 'REQUEST',
    serviceType,
    consoleModel,
    issueCategory,
    description: description || 'Please share pricing and availability.',
    customerName: customerName || user?.displayName || 'Customer',
    phone: phone || 'N/A',
    preferredDate,
  });

  return (
    <section className="max-w-7xl mx-auto px-6 py-14 sm:py-20 space-y-16 border-t border-white/[0.08]">
      {/* Console Services Overview */}
      <div className="space-y-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F3EE] tracking-tight">
            Repairs, hiring, jailbreaking &amp; games
          </h2>
          <p className="mt-2.5 text-sm text-neutral-400 leading-relaxed">
            Bring your console for fast diagnostics, hire a complete gaming setup for events, or get jailbreak services and game installations loaded directly onto your console.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#060607] border border-white/10 rounded-xl p-6 space-y-3">
            <Wrench className="w-6 h-6 text-[#F5F3EE] stroke-[1.5]" />
            <h3 className="text-base font-semibold text-[#F5F3EE]">Console &amp; Controller Repair</h3>
            <p className="text-sm text-neutral-400 leading-relaxed">
              HDMI port replacement, thermal paste &amp; fan cleaning, stick drift fixes, power supply faults, and disk drive servicing.
            </p>
          </div>
          <div className="bg-[#060607] border border-white/10 rounded-xl p-6 space-y-3">
            <Cpu className="w-6 h-6 text-[#F5F3EE] stroke-[1.5]" />
            <h3 className="text-base font-semibold text-[#F5F3EE]">Jailbreaking &amp; Firmware</h3>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Safe software optimization, firmware checks, storage upgrades, and custom console setup for eligible PS4, PS3, and Switch models.
            </p>
          </div>
          <div className="bg-[#060607] border border-white/10 rounded-xl p-6 space-y-3">
            <Disc3 className="w-6 h-6 text-[#F5F3EE] stroke-[1.5]" />
            <h3 className="text-base font-semibold text-[#F5F3EE]">Game Sales &amp; Installation</h3>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Latest sports, action, racing, and multiplayer titles available for sale and direct console installation.
            </p>
          </div>
        </div>
      </div>

      {/* Console Hiring Packages */}
      <div className="space-y-6">
        <h3 className="font-display text-2xl font-semibold text-[#F5F3EE]">
          Console hiring packages
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CONSOLE_HIRE_PACKAGES.map((pkg) => (
            <article
              key={pkg.id}
              className="flex flex-col bg-[#060607] border border-white/10 rounded-xl p-6 gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <Gamepad2 className="w-5 h-5 text-neutral-400 stroke-[1.5]" />
                <span className="font-mono text-xs text-neutral-500">{pkg.unit}</span>
              </div>
              <div>
                <h4 className="text-base font-semibold text-[#F5F3EE]">{pkg.title}</h4>
                <p className="mt-2 font-mono text-2xl font-semibold text-[#F5F3EE] tabular-nums">
                  {formatPrice(pkg.rate, settings.currency)}
                </p>
                <p className="mt-2 text-xs text-neutral-400 leading-relaxed">{pkg.details}</p>
              </div>
              <button
                type="button"
                onClick={() => selectQuickHire(pkg.title)}
                className="mt-auto w-full py-2.5 text-xs font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors"
              >
                Book console hire
              </button>
            </article>
          ))}
        </div>
      </div>

      {/* Live Repair / Hire / Jailbreak / Games Request Form */}
      <div
        id="service-form"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-[#060607] border border-white/10 rounded-2xl p-6 sm:p-10"
      >
        <div className="lg:col-span-5 space-y-4">
          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F3EE] leading-tight">
            Describe your repair or book a service
          </h3>
          <p className="text-sm text-neutral-400 leading-relaxed">
            Tell us your console model and what needs fixing, hiring, jailbreaking, or installing. Submitting notifies us immediately, or message either WhatsApp line directly.
          </p>

          <div className="pt-2 grid grid-cols-2 gap-2.5">
            <a
              href={buildWhatsAppUrl(settings.whatsappNumber, draftMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] hover:bg-[#25D366]/20 transition-colors text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp 1</span>
            </a>
            <a
              href={buildWhatsAppUrl(settings.whatsappNumberSecondary, draftMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#25D366]/10 border border-[#25D366]/30 text-[#25D366] hover:bg-[#25D366]/20 transition-colors text-xs font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp 2</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-7">
          {submitted ? (
            <div className="bg-black border border-white/10 rounded-xl p-8 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#25D366] mx-auto" />
              <div>
                <p className="font-mono text-xs text-neutral-400">{submitted.requestNumber}</p>
                <h4 className="mt-1 text-xl font-semibold text-[#F5F3EE]">
                  Service request sent
                </h4>
                <p className="mt-2 text-sm text-neutral-400">
                  We received your {submitted.serviceType} details for {submitted.consoleModel}. Send a quick WhatsApp copy to reach us even faster.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsappNumber,
                    buildServiceRequestMessage(submitted),
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#25D366] text-[#05180B]"
                >
                  <MessageCircle className="w-4 h-4" />
                  Chat on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="px-5 py-2.5 text-xs font-medium rounded-lg border border-white/15 text-[#F5F3EE] hover:bg-white/5"
                >
                  Submit another request
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5 p-1 bg-black border border-white/10 rounded-lg">
                {(
                  [
                    { id: 'repair', label: 'Repair' },
                    { id: 'hire', label: 'Console Hire' },
                    { id: 'jailbreak', label: 'Jailbreak' },
                    { id: 'games', label: 'Buy / Install Games' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setServiceType(t.id)}
                    className={`flex-1 min-w-[100px] px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      serviceType === t.id
                        ? 'bg-[#F5F3EE] text-black'
                        : 'text-neutral-400 hover:text-[#F5F3EE]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Console model</label>
                  <select
                    value={consoleModel}
                    onChange={(e) => setConsoleModel(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] focus:outline-none focus:border-[#F5F3EE]"
                  >
                    {CONSOLE_MODELS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Issue / Request type</label>
                  <select
                    value={issueCategory}
                    onChange={(e) => setIssueCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] focus:outline-none focus:border-[#F5F3EE]"
                  >
                    {REPAIR_ISSUES.map((issue) => (
                      <option key={issue} value={issue}>
                        {issue}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-neutral-300 mb-1.5">
                  Describe the issue, games you want, or hire dates
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Example: PS4 Pro shows no display after power outage, or I need PS5 hire for Saturday with 2 controllers and FC25..."
                  className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] placeholder-neutral-600 focus:outline-none focus:border-[#F5F3EE] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Your name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] focus:outline-none focus:border-[#F5F3EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    minLength={5}
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="07XX XXX XXX"
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] focus:outline-none focus:border-[#F5F3EE]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-neutral-300 mb-1.5">
                    Preferred date
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 text-sm bg-black border border-white/15 rounded-lg text-[#F5F3EE] focus:outline-none focus:border-[#F5F3EE]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 text-sm font-semibold rounded-lg bg-[#F5F3EE] hover:bg-[#E6E2D8] text-black transition-colors disabled:opacity-50"
              >
                {submitting
                  ? 'Sending request...'
                  : user
                  ? 'Submit service request'
                  : 'Sign in & submit request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
