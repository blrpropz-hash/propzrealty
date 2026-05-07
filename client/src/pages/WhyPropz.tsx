import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SiteFooter } from "@/components/layout/SiteFooter";
import ImageHeroSlider from "@/components/ImageHeroSlider";
import heroBg from "@/assets/hero-bg.jpg";
import heroAltOne from "@/assets/project-1.jpg";
import heroAltTwo from "@/assets/project-2.jpg";
import { submitLead } from "@/services/leadService";
import { isOtpBypassEnabled } from "@/lib/featureFlags";
import { formatMarketingContinueError } from "@/lib/marketingFormErrors";
import { requestOtp, verifyOtp } from "@/services/otpService";
import { trackCta } from "@/lib/ctaTracker";
import { applySeo } from "@/lib/seo";
import {
  MapPin,
  Clock,
  FileText,
  TrendingUp,
  Building,
  CheckCircle,
  X,
  ChevronUp,
  ChevronDown,
  User,
  Phone,
  Loader2,
} from "lucide-react";

function PrimaryCTA({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => { trackCta({ ctaType: "other", project: "WhyPropz Expert CTA" }); onClick(); }}
      className={`rounded-2xl bg-primary px-8 py-4 text-lg font-semibold text-primary-foreground shadow-glass transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/92 hover:shadow-card-hover active:scale-[0.98] ${className}`}
    >
      Talk to our Property Expert Online
    </button>
  );
}

function Section({ id, children, className = "" }: { id?: string; children: React.ReactNode; className?: string }) {
  return <section id={id} className={`py-16 md:py-24 ${className}`}>{children}</section>;
}

function CTAModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Name is required";
    if (!/^\d{10}$/.test(phone)) errs.phone = "Phone number must be exactly 10 digits";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setErrors({});
    try {
      if (isOtpBypassEnabled()) {
        await submitLead({
          name: name.trim(),
          phone,
          projectInterested: "WhyPropz CTA",
          location: "Website",
        });
        setSubmitted(true);
        return;
      }
      const { sessionId } = await requestOtp(phone);
      setOtpSessionId(sessionId);
      setStep("otp");
    } catch (error) {
      console.error("Submit Error:", error);
      setErrors({ form: formatMarketingContinueError(error, isOtpBypassEnabled()) });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!otpSessionId) {
      setErrors({ otp: "Please request OTP again." });
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: "Enter a valid 6-digit OTP." });
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      await verifyOtp(otpSessionId, otp, name.trim());

      await submitLead({
        name,
        phone,
        projectInterested: "WhyPropz CTA",
        location: "Website",
      });

      setSubmitted(true);
    } catch (error) {
      console.error("OTP Verify Error:", error);
      setErrors({ otp: "Invalid OTP. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-hero w-full max-w-md overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">Talk to our Property Expert</h3>
            <p className="text-sm text-muted-foreground font-body mt-0.5">Get personalized guidance for your home purchase</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-muted transition-colors">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <div className="p-5">
          {submitted ? (
            <div className="text-center py-6">
              <CheckCircle className="h-16 w-16 text-primary mx-auto mb-4" />
              <h4 className="font-display text-xl font-bold text-foreground">Thanks!</h4>
              <p className="text-sm text-muted-foreground mt-2">Now choose your preferred time slot.</p>
              <a href="https://calendly.com/" target="_blank" rel="noopener noreferrer" className="mt-6 inline-block px-8 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors">
                Schedule on Calendly
              </a>
            </div>
          ) : step === "form" ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errors.form && <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20"><p className="text-xs text-destructive">{errors.form}</p></div>}
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5"><User className="h-4 w-4 text-primary" /> Full Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your name" className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm font-body" />
                {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5"><Phone className="h-4 w-4 text-primary" /> Phone Number</label>
                <div className="flex gap-2">
                  <span className="px-3 py-3 rounded-xl border bg-muted text-sm">+91</span>
                  <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="10-digit number" maxLength={10} className="flex-1 px-4 py-3 rounded-xl border bg-background text-foreground text-sm" />
                </div>
                {errors.phone && <p className="text-xs text-destructive mt-1">{errors.phone}</p>}
              </div>
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60 hover:bg-primary/90 transition-colors">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                ) : isOtpBypassEnabled() ? (
                  "Submit"
                ) : (
                  "Continue with OTP"
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              {errors.otp && <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20"><p className="text-xs text-destructive">{errors.otp}</p></div>}
              <div className="p-3 rounded-lg bg-muted/40 border">
                <p className="text-sm text-foreground font-body font-medium">Verify OTP to continue</p>
                <p className="text-xs text-muted-foreground mt-1">Please enter the 6-digit OTP sent to your phone.</p>
              </div>
              <div>
                <label className="flex items-center gap-2 text-sm font-medium text-foreground font-body mb-1.5"><Phone className="h-4 w-4 text-primary" /> OTP</label>
                <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit OTP" maxLength={6} className="w-full px-4 py-3 rounded-xl border bg-background text-foreground text-sm font-body" />
              </div>
              <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-60 hover:bg-primary/90 transition-colors">
                {loading ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : "Verify & Submit"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function FAQItem({ question, answer, isOpen, onToggle }: { question: string; answer: React.ReactNode; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border-b last:border-b-0">
      <button onClick={onToggle} className="w-full py-5 flex items-center justify-between text-left">
        <span className="font-display text-lg font-semibold text-foreground pr-4">{question}</span>
        {isOpen ? <ChevronUp className="h-5 w-5 text-primary shrink-0" /> : <ChevronDown className="h-5 w-5 text-primary shrink-0" />}
      </button>
      {isOpen && <div className="pb-5 text-muted-foreground font-body leading-relaxed animate-fade-in">{answer}</div>}
    </div>
  );
}

export default function WhyPropz() {
  useEffect(() => {
    applySeo({
      title: "Why Propz Realty | Buyer-first Property Advisory",
      description:
        "Understand how Propz Realty helps homebuyers compare projects, reduce risk, and book confident site visits with expert guidance.",
      canonicalUrl: "https://propzrealty.in/why-propz",
      keywords: ["why propz realty", "property advisory Bengaluru", "home buying guidance"],
    });
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [openFAQs, setOpenFAQs] = useState<Record<string, boolean>>({});

  const toggleFAQ = (key: string) => setOpenFAQs((prev) => ({ ...prev, [key]: !prev[key] }));

  const faqData = {
    consultation: [
      { key: "q1", question: "What happens in the 60-minute session?", answer: "We analyze your budget, location preferences, family needs, and timeline. You receive location recommendations, legal checklist, EMI stress test, and infrastructure insights." },
      { key: "q2", question: "Is ₹99 a one-time fee?", answer: "Yes. One-time transparent fee. No upsells or hidden charges." },
      { key: "q3", question: "Will I get call recording?", answer: "Yes. You receive call recording and summary report." },
    ],
    legal: [
      { key: "q4", question: "What is RERA?", answer: "RERA protects home buyers by ensuring builder transparency and legal compliance." },
      { key: "q5", question: "What is A-Khata vs B-Khata?", answer: "A-Khata is legally approved. B-Khata has documentation issues and risks." },
      { key: "q6", question: "What documents should I verify?", answer: "Title deed, EC, RERA registration, building plan, Khata certificate, occupancy certificate etc." },
    ],
    buying: [
      { key: "q7", question: "How to choose the right location?", answer: "We analyze commute time, infrastructure, schools, water reliability, and future developments." },
      { key: "q8", question: "Ready-to-move vs under-construction?", answer: "Under construction is cheaper but risky. Ready is safer but costlier." },
      { key: "q9", question: "How to compare home loans?", answer: "Look at interest rate, processing fee, tenure flexibility, and prepayment rules." },
    ],
  };

  return (
    <div className="min-h-screen bg-mesh">
      <main>
        <ImageHeroSlider
          slides={[
            {
              image: heroBg,
              alt: "Why Propz Realty banner 1",
            },
            {
              image: heroAltOne,
              alt: "Why Propz Realty banner 2",
            },
            {
              image: heroAltTwo,
              alt: "Why Propz Realty banner 3",
            },
          ]}
        >
          <div className="max-w-4xl rounded-3xl border border-white/35 bg-gradient-to-br from-white/20 to-white/5 p-6 md:p-10 shadow-2xl backdrop-blur-xl">
            <div className="mb-5 inline-flex items-center rounded-full border border-white/40 bg-white/10 px-4 py-1.5 text-xs md:text-sm font-semibold uppercase tracking-widest text-white/90">
              Trusted by 500+ Bangalore families
            </div>
            <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-tight mb-6">Stop Guessing.<br />Start Buying.</h1>
            <p className="text-lg md:text-xl text-white/90 font-body mb-8 max-w-2xl leading-relaxed">Get expert guidance on your Bangalore home purchase. 60 minutes of personalized strategy that could save you lakhs.</p>
            <PrimaryCTA onClick={() => setIsModalOpen(true)} className="shadow-2xl !bg-white/95 !text-foreground hover:!bg-white" />
          </div>
        </ImageHeroSlider>

        <Section className="bg-muted/25 backdrop-blur-sm">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center mb-12">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">Why Bangalore Real Estate is Tricky</h2>
              <p className="text-muted-foreground font-body text-lg">Get expert guidance on your Bangalore home purchase. 60 minutes of personalized strategy that could save you lakhs.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              <div className="glass-panel p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-5"><Clock className="h-7 w-7 text-primary" /></div>
                <h3 className="font-display text-xl font-bold text-foreground mb-3">The Traffic Trap</h3>
                <p className="text-muted-foreground font-body leading-relaxed">That 'well-connected' area adds 2 hours to your daily commute. We map real travel times, not marketing claims.</p>
              </div>
              <div className="glass-panel p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-5"><MapPin className="h-7 w-7 text-primary" /></div>
                <h3 className="font-display text-xl font-bold text-foreground mb-3">The Water Worry</h3>
                <p className="text-muted-foreground font-body leading-relaxed">Borewell today, water tanker tomorrow? We know which areas have reliable water supply and which don't.</p>
              </div>
              <div className="glass-panel p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
                <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mb-5"><FileText className="h-7 w-7 text-primary" /></div>
                <h3 className="font-display text-xl font-bold text-foreground mb-3">The Legal Maze</h3>
                <p className="text-muted-foreground font-body leading-relaxed">A-Khata, B-Khata, RERA — confused? One wrong document can cost you your life savings.</p>
              </div>
            </div>
          </div>
        </Section>

        <Section>
          <div className="container">
            <div className="max-w-3xl mx-auto text-center mb-12">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-4">60 Minutes That Will Save You 6 Lakhs</h2>
              <p className="text-muted-foreground font-body text-lg">Here's exactly what you'll walk away with after your strategy session.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
              <div className="glass-panel p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4"><MapPin className="h-6 w-6 text-primary" /></div>
                <h3 className="font-display text-lg font-bold text-foreground mb-2">Personalized Location Mapping</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed">Get 3-5 shortlisted areas based on your office location, budget, and lifestyle preferences.</p>
              </div>
              <div className="glass-panel p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4"><FileText className="h-6 w-6 text-primary" /></div>
                <h3 className="font-display text-lg font-bold text-foreground mb-2">Document Checklist</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed">15-point verification checklist to ensure your property is legally sound and RERA compliant.</p>
              </div>
              <div className="glass-panel p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4"><TrendingUp className="h-6 w-6 text-primary" /></div>
                <h3 className="font-display text-lg font-bold text-foreground mb-2">The EMI Stress-Test</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed">Know exactly what you can afford without compromising your lifestyle or future goals.</p>
              </div>
              <div className="glass-panel p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/25">
                <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4"><Building className="h-6 w-6 text-primary" /></div>
                <h3 className="font-display text-lg font-bold text-foreground mb-2">Infrastructure Roadmap</h3>
                <p className="text-muted-foreground font-body text-sm leading-relaxed">Upcoming metro lines, IT parks, and developments that will impact property values.</p>
              </div>
            </div>
          </div>
        </Section>

        <Section className="bg-muted/25 backdrop-blur-sm">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-6">Don't Buy a Home Based on a Brochure.<br />Buy Based on the Truth.</h2>
              <p className="text-muted-foreground font-body text-lg mb-8 leading-relaxed">Propz Realty is India's first review-backed property platform. We combine real neighbor feedback with expert legal and banking support to ensure your "dream home" isn't a legal nightmare.</p>
              <PrimaryCTA onClick={() => setIsModalOpen(true)} />
            </div>
          </div>
        </Section>

        <Section>
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground text-center mb-12">The Propz Realty Advantage</h2>
              <div className="overflow-x-auto rounded-2xl border shadow-card">
                <table className="w-full border-collapse bg-card">
                  <thead>
                    <tr className="bg-primary/5">
                      <th className="text-left py-5 px-6 font-display text-lg font-bold text-foreground border-b">Category</th>
                      <th className="text-center py-5 px-6 font-display text-lg font-bold text-primary border-b border-l">With Propz Realty ✓</th>
                      <th className="text-center py-5 px-6 font-display text-lg font-bold text-muted-foreground border-b border-l">Going Alone ✗</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-6 font-body text-foreground border-b">Location Analysis</td>
                      <td className="py-4 px-6 text-center text-primary font-body border-b border-l">Expert mapping based on your lifestyle</td>
                      <td className="py-4 px-6 text-center text-muted-foreground font-body border-b border-l">Builder marketing claims</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-6 font-body text-foreground border-b">Legal Verification</td>
                      <td className="py-4 px-6 text-center text-primary font-body border-b border-l">15-point document checklist</td>
                      <td className="py-4 px-6 text-center text-muted-foreground font-body border-b border-l">Risky assumptions</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-6 font-body text-foreground border-b">Loan Guidance</td>
                      <td className="py-4 px-6 text-center text-primary font-body border-b border-l">Compare 10+ banks</td>
                      <td className="py-4 px-6 text-center text-muted-foreground font-body border-b border-l">First bank offer</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-6 font-body text-foreground border-b">Time Spent</td>
                      <td className="py-4 px-6 text-center text-primary font-body border-b border-l">60 minutes expert session</td>
                      <td className="py-4 px-6 text-center text-muted-foreground font-body border-b border-l">100+ hours research</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-6 font-body text-foreground">Hidden Costs</td>
                      <td className="py-4 px-6 text-center text-primary font-body border-l">Explained upfront</td>
                      <td className="py-4 px-6 text-center text-muted-foreground font-body border-l">Surprise charges</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Section>

        <Section className="bg-muted/30">
          <div className="container">
            <div className="max-w-5xl mx-auto">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground text-center mb-12">What Propz Realty Brings On Table</h2>
              <div className="overflow-x-auto rounded-2xl border shadow-card">
                <table className="w-full border-collapse bg-card">
                  <thead>
                    <tr className="bg-primary/5">
                      <th className="text-left py-5 px-4 font-display text-base md:text-lg font-bold text-foreground border-b">Feature</th>
                      <th className="text-center py-5 px-4 font-display text-base md:text-lg font-bold text-primary border-b border-l">Buying via Propz Realty</th>
                      <th className="text-center py-5 px-4 font-display text-base md:text-lg font-bold text-muted-foreground border-b border-l">Buying Directly from Developer</th>
                      <th className="text-center py-5 px-4 font-display text-base md:text-lg font-bold text-muted-foreground border-b border-l">Buying by Yourself (DIY)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-4 font-body text-foreground border-b">Objectivity</td>
                      <td className="py-4 px-4 text-center text-primary font-body text-sm border-b border-l">Unbiased advice</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Biased sales pitch</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Hard to compare builders</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-4 font-body text-foreground border-b">Negotiation</td>
                      <td className="py-4 px-4 text-center text-primary font-body text-sm border-b border-l">Expert closing price knowledge</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Standard builder price</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Weak negotiation</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-4 font-body text-foreground border-b">Legal Safety</td>
                      <td className="py-4 px-4 text-center text-primary font-body text-sm border-b border-l">Independent document audit</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Developer lawyer</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">High risk</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-4 font-body text-foreground border-b">Time Saved</td>
                      <td className="py-4 px-4 text-center text-primary font-body text-sm border-b border-l">We filter the best</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Many wasted visits</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-b border-l">Huge research time</td>
                    </tr>
                    <tr className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-4 font-body text-foreground">Banking</td>
                      <td className="py-4 px-4 text-center text-primary font-body text-sm border-l">Compare 10+ banks</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-l">Preferred bank only</td>
                      <td className="py-4 px-4 text-center text-muted-foreground font-body text-sm border-l">Manual bank visits</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Section>

        <Section className="bg-muted/25 backdrop-blur-sm">
          <div className="container">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground mb-6">Why Choose Us</h2>
              <p className="text-muted-foreground font-body text-lg leading-relaxed">At Propz Realty, we are not real estate agents; we are your dedicated home-buying advisor and legal consultant. Unlike traditional brokers who prioritize pushing sales, we prioritize your peace of mind.</p>
              <p className="text-muted-foreground font-body text-lg leading-relaxed mt-4">With deep understanding of Bangalore's complex real estate landscape-from A-Khata vs B-Khata legalities to commute times and water reliability-we help you see the truth behind every brochure.</p>
              <p className="text-muted-foreground font-body text-lg leading-relaxed mt-4">Over 500 families have avoided costly mistakes using our unbiased multi-point verification process and expert strategy sessions.</p>
              <p className="text-muted-foreground font-body text-lg leading-relaxed mt-4 font-semibold text-foreground">When you choose Propz Realty, you choose clarity, integrity, and a partner who is always on your side.</p>
            </div>
          </div>
        </Section>

        <Section>
          <div className="container">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground text-center mb-12">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="text-center">
                <div className="w-20 h-20 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-bold font-display">1</div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">Book</h3>
                <p className="text-muted-foreground font-body">Pay ₹99 and choose your preferred time slot</p>
              </div>
              <div className="text-center">
                <div className="w-20 h-20 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-bold font-display">2</div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">Profile</h3>
                <p className="text-muted-foreground font-body">Share your requirements via a quick form</p>
              </div>
              <div className="text-center">
                <div className="w-20 h-20 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center mx-auto mb-4 text-3xl font-bold font-display">3</div>
                <h3 className="font-display text-xl font-bold text-foreground mb-2">Strategize</h3>
                <p className="text-muted-foreground font-body">Get guidance in a 1 hour video call</p>
              </div>
            </div>
          </div>
        </Section>

        <Section className="bg-muted/25 backdrop-blur-sm">
          <div className="container">
            <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground text-center mb-10">Frequently Asked Questions</h2>
            <div className="max-w-3xl mx-auto mb-10">
              <h3 className="font-display text-xl font-bold text-foreground mb-4">Consultation</h3>
              {faqData.consultation.map((faq) => <FAQItem key={faq.key} question={faq.question} answer={faq.answer} isOpen={!!openFAQs[faq.key]} onToggle={() => toggleFAQ(faq.key)} />)}
            </div>
            <div className="max-w-3xl mx-auto mb-10">
              <h3 className="font-display text-xl font-bold text-foreground mb-4">Legal</h3>
              {faqData.legal.map((faq) => <FAQItem key={faq.key} question={faq.question} answer={faq.answer} isOpen={!!openFAQs[faq.key]} onToggle={() => toggleFAQ(faq.key)} />)}
            </div>
            <div className="max-w-3xl mx-auto">
              <h3 className="font-display text-xl font-bold text-foreground mb-4">Home Buying</h3>
              {faqData.buying.map((faq) => <FAQItem key={faq.key} question={faq.question} answer={faq.answer} isOpen={!!openFAQs[faq.key]} onToggle={() => toggleFAQ(faq.key)} />)}
            </div>
          </div>
        </Section>

        <Section className="bg-primary text-primary-foreground">
          <div className="container text-center">
            <h2 className="font-display text-3xl md:text-4xl font-bold mb-4">Ready to Find Your Dream Home?</h2>
            <p className="text-primary-foreground/80 font-body text-lg mb-8 max-w-2xl mx-auto">Let our experts guide you through the process.</p>
            <button onClick={() => setIsModalOpen(true)} className="px-8 py-4 bg-white text-primary font-semibold text-lg rounded-2xl hover:bg-white/90 transition-all hover:scale-105 shadow-lg">Talk to our Property Expert Online</button>
          </div>
        </Section>
      </main>

      <SiteFooter />

      <CTAModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

