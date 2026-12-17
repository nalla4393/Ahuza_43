import AdStudio from './AdStudio';
import SocialScheduler from './SocialScheduler';
import MarketingAutomations from './MarketingAutomations';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, BarChart3, Box, Check, CreditCard, Headphones, Image, LoaderCircle, Mail, MessageCircle, Megaphone, PackageCheck, Plus, Send, Settings2, Sparkles, Trash2, X } from 'lucide-react';
import { removeSentenceFullStops } from './siteCopy';
import ProductImageManager from './ProductImageManager';
import ImageSettingsPanel from './ImageSettingsPanel';
import StorefrontSearch from './StorefrontSearch';
import type { ImageSettings, ProductImage } from './imageTypes';
import './owner-agent.css';
import { defaultStorefrontCopy, storefrontCopyFields, type StorefrontCopyId } from '../shared/storefrontCopy';
import { defaultStorefrontSocialLinks, storefrontSocialPlatforms, type StorefrontSocialLinks } from '../shared/storefrontSocial';
import type { ProductDetails, ProductStockStatus } from '../shared/productDetails';
import { productPricing, productStockStatus } from '../shared/productPricing';
import { generateProductDescription } from '../shared/productDescription';

type Product = ProductDetails & { id: string; name: string; description: string; price: number; sku: string; stock: number; stockStatus?: ProductStockStatus; discountPercent?: number; category: string; imageUrl: string; active: boolean; ghostMannequin: { imageUrl?: string; tags: string[]; background?: string }; images?: ProductImage[]; mainImageId?: string; sizes?: string[] };
type Content = { announcement: string; heroEyebrow: string; heroTitle: string; heroDescription: string; heroImageUrl: string; storyHeading: string; storyBody: string; storyImageUrl: string; brandLogoUrl?: string; circleImages?: Record<string, string>; circleLabels?: Record<string, string>; bannerImages?: Record<string, string>; socialLinks: StorefrontSocialLinks; copy: Record<StorefrontCopyId, string> };
type Order = { id: string; status: string; amount: number; currency: string; createdAt: string; paymentMethod?: 'upi' | 'cod'; paymentReference?: string; payuTxnId?: string; payerUpiId?: string; trackingNumber?: string; trackingUrl?: string; paymentVerifiedAt?: string; paymentStatus?: string; manualPaymentReference?: string; manualPaymentProof?: { id: string; mimeType: string; uploadedAt: string }; paymentProofPreviewUrl?: string; paymentVerificationMethod?: string; shippingAddress: { name: string; addressLine1: string; addressLine2?: string; city: string; state: string; postalCode: string; phone: string }; items: { name: string; sku: string; quantity: number; size?: string }[]; review?: { rating: number; comment?: string; createdAt: string }; returnRequest?: { action: string; reason: string; status: string } };
type Analytics = { eventCounts: Record<string, number>; orderCount: number; paidRevenue: number; currency: string; lowStock: { id: string; name: string; sku: string; stock: number }[] };
type IntegrationStatus = { email: boolean; followUps: boolean; ai: boolean };
type PayUSettingsStatus = { configured: boolean; hasMerchantKey: boolean; hasMerchantSalt: boolean; mode: 'test' | 'production'; callbackUrl: string; webhookUrl: string; paymentLink?: string; managedInOwnerStudio: boolean };
type PayUSettingsForm = { merchantKey: string; merchantSalt: string; mode: 'test' | 'production'; callbackUrl: string; webhookUrl: string; paymentLink: string };
type SupportTicket = { id: string; email: string; message: string; category: 'delivery' | 'complaint' | 'general'; status: 'open' | 'resolved'; createdAt: string };
type PaymentAlert = { id: string; amount: number; transactionReference: string; receivedAt: string; status: string; matchedOrderId?: string; reviewedAt?: string; transactionAt?: string; transactionTimezone?: string; transactionType?: string; accountSuffix?: string; additionalReference?: string; sender?: string; duplicateConflict?: boolean; history?: { at: string; action: string; messageId?: string; orderId?: string }[]; candidates: { id: string; createdAt: string; status: string; customerName: string; matchLevel: 'amount_and_time' | 'amount_only' | 'timing_mismatch'; reasons: string[] }[] };
type PaymentAlertHistory = Omit<PaymentAlert, 'candidates'>;
type PaymentAlertsResponse = { configured: boolean; alerts: PaymentAlert[]; history: PaymentAlertHistory[] };
type PaymentProofReview = { id: string; amount: number; createdAt: string; uploadedAt: string; status: string; customerName: string; note: string };
type EmailKind = 'alert' | 'thank_you' | 'follow_up';
type EmailDraft = { orderId: string; kind: EmailKind; to: string; subject: string; body: string };
type AgentAction =
  | { type: 'update_stock'; productId: string; productName: string; sku: string; previousStock: number; stock: number }
  | { type: 'update_order_status'; orderId: string; previousStatus: string; status: 'shipped' | 'delivered' }
  | { type: 'draft_email'; orderId: string; kind: EmailKind };
type Tab = 'overview' | 'products' | 'imageSettings' | 'content' | 'orders' | 'support' | 'marketing' | 'ads' | 'email' | 'assistant' | 'social' | 'payments';
const circleLabels = ['Women', 'Men', 'Kurtis', 'Frocks', 'Kurta Sets', 'Lehengas', 'Night Suits', 'Track Suits', 'New Arrivals', 'Bestsellers', 'Sale'];
const bannerSlots = [{ key: 'new', label: 'New Arrivals banner' }, { key: 'sale', label: 'Season sale banner' }, { key: 'festive', label: 'Festive edit banner' }];
type Props = { onClose: () => void; onProductsChange: (products: Product[]) => void; onContentChange: (content: Content) => void; onSiteStatusChange: (published: boolean) => void; onImageSettingsChange: (settings: ImageSettings) => void; onShippingChargeChange: (amount: number) => void };

const emptyContent: Content = { announcement: '', heroEyebrow: '', heroTitle: '', heroDescription: '', heroImageUrl: '', storyHeading: '', storyBody: '', storyImageUrl: '', circleImages: {}, circleLabels: {}, bannerImages: {}, socialLinks: { ...defaultStorefrontSocialLinks }, copy: defaultStorefrontCopy };
const tabs: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 }, { id: 'products', label: 'Products & stock', icon: Box },
  { id: 'imageSettings', label: 'Image Settings', icon: Image }, { id: 'content', label: 'Storefront', icon: Image }, { id: 'orders', label: 'Orders & receipts', icon: PackageCheck }, { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'support', label: 'Support tickets', icon: Headphones }, { id: 'marketing', label: 'Marketing', icon: Megaphone }, { id: 'ads', label: 'Ad agent', icon: Sparkles },
  { id: 'email', label: 'Email agent', icon: Mail }, { id: 'assistant', label: 'AI agent', icon: MessageCircle },
  { id: 'social', label: 'Social posting', icon: Sparkles },
];
const storefrontCopyGroups = [...new Set(storefrontCopyFields.map(({ group }) => group))];

async function ownerRequest<T>(key: string, url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', 'X-Owner-Key': key, ...init.headers } });
  const payload = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || 'The request could not be completed');
  return payload;
}

const money = (amount: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
const initialProduct = (): Product => ({ id: '', name: '', description: '', price: 0, sku: '', stock: 0, stockStatus: 'in_stock', category: '', imageUrl: '', active: true, ghostMannequin: { tags: [] } });
const standardSizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'Free size'];

function AvailableSizes({ sizes, onChange }: { sizes: string[]; onChange: (sizes: string[]) => void }) {
  const [customSize, setCustomSize] = useState('');
  function toggle(size: string) {
    onChange(sizes.includes(size) ? sizes.filter((item) => item !== size) : [...sizes, size]);
  }
  function addCustomSize() {
    const size = customSize.trim();
    if (size && !sizes.some((item) => item.toLowerCase() === size.toLowerCase()) && sizes.length < 20) {
      onChange([...sizes, size]);
      setCustomSize('');
    }
  }
  return <fieldset className="available-sizes"><legend>Available sizes <small>Leave all unchecked if this product has no size options</small></legend>
    <div className="size-options">{standardSizes.map((size) => <label className={`size-option ${sizes.includes(size) ? 'selected' : ''}`} key={size}><input type="checkbox" checked={sizes.includes(size)} onChange={() => toggle(size)} /><span>{size}</span></label>)}
      {sizes.filter((size) => !standardSizes.includes(size)).map((size) => <label className="size-option selected custom-size-option" key={size}><input type="checkbox" checked onChange={() => toggle(size)} /><span>{size}</span></label>)}</div>
    <div className="custom-size-entry"><input aria-label="Add a custom size" value={customSize} maxLength={20} onChange={(event) => setCustomSize(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addCustomSize(); } }} placeholder="Add custom size (e.g 28, 30)" /><button type="button" className="studio-secondary" onClick={addCustomSize} disabled={!customSize.trim() || sizes.length >= 20}>Add size</button></div>
  </fieldset>;
}

function MarketingDashboard({ integrations, eventCounts }: { integrations: IntegrationStatus | null; eventCounts: Record<string, number> }) {
  return <section className="studio-section studio-marketing">
    <section className="studio-panel">
      <div className="studio-panel-heading"><div><h2>Connected services</h2><span>Status of the services the store uses</span></div><Settings2 size={18} /></div>
      {integrations && <div className="integration-grid">{([['Gemini AI', integrations.ai], ['Transactional email', integrations.email], ['7-day follow-up scheduler', integrations.followUps]] as [string, boolean][]).map(([label, enabled]) => <div className="integration-row" key={label}><span className={enabled ? 'integration-on' : 'integration-off'} />{label}<b>{enabled ? 'Connected' : 'Not configured'}</b></div>)}</div>}
    </section>
    <section className="studio-panel"><div className="studio-panel-heading"><div><h2>Event activity</h2><span>Counts recorded by the storefront</span></div></div><div className="event-chips">{Object.entries(eventCounts).map(([name, count]) => <span key={name}>{name.replaceAll('_', ' ')} <b>{count}</b></span>)}</div></section>
  </section>;
}

function EmailAgentPanel({ orders, emailEnabled, selectedOrderId, kind, draft, reviewed, sent, busy, onSelectOrder, onSelectKind, onGenerate, onDraftChange, onReview, onSend }: {
  orders: Order[];
  emailEnabled: boolean;
  selectedOrderId: string;
  kind: EmailKind;
  draft: EmailDraft | null;
  reviewed: boolean;
  sent: boolean;
  busy: boolean;
  onSelectOrder: (orderId: string) => void;
  onSelectKind: (kind: EmailKind) => void;
  onGenerate: () => void;
  onDraftChange: (field: 'subject' | 'body', value: string) => void;
  onReview: (reviewed: boolean) => void;
  onSend: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const eligibleOrders = orders.filter((order) => ['paid', 'shipped', 'delivered'].includes(order.status));
  const eligibleForKind = kind === 'follow_up' ? eligibleOrders.filter((order) => order.status === 'delivered') : eligibleOrders;

  return <section className="studio-section studio-email-agent">
    <section className="studio-panel">
      <div className="studio-panel-heading"><div><h2>AI customer email agent</h2><span>Generate a draft from verified order details, review it, then send</span></div><Sparkles size={18} /></div>
      <p className="studio-muted">Manual email drafts are separate from automatic order confirmations and shipping notices AI drafting needs OPENAI_API_KEY (or GEMINI_API_KEY)</p>
      <div className="studio-form-grid">
        <label>Order<select value={selectedOrderId} onChange={(event) => onSelectOrder(event.target.value)} disabled={eligibleOrders.length === 0}>
          {eligibleOrders.length === 0 && <option value="">No paid orders available</option>}
          {eligibleOrders.map((order) => <option key={order.id} value={order.id}>{order.shippingAddress.name} · {order.id.slice(0, 8)} · {order.status}</option>)}
        </select></label>
        <label>Email type<select value={kind} onChange={(event) => onSelectKind(event.target.value as EmailKind)}>
          <option value="alert">Order alert</option><option value="thank_you">Thank-you message</option><option value="follow_up">Post-delivery follow-up</option>
        </select></label>
      </div>
      {kind === 'follow_up' && eligibleForKind.length === 0 && <p className="studio-muted">A follow-up can be drafted after an order is marked delivered</p>}
      <button className="studio-primary" type="button" onClick={onGenerate} disabled={busy || eligibleForKind.length === 0}>{busy ? 'Drafting…' : 'Draft email with AI'} <Sparkles size={15} /></button>
      {draft && <form className="studio-email-draft" onSubmit={onSend}>
        <p className="studio-email-recipient"><Mail size={15} /> To: {draft.to}</p>
        <label>Subject<input value={draft.subject} onChange={(event) => onDraftChange('subject', event.target.value)} maxLength={180} required /></label>
        <label>Message<textarea value={draft.body} onChange={(event) => onDraftChange('body', event.target.value)} rows={8} maxLength={5000} required /></label>
        <label className="studio-email-review"><input type="checkbox" checked={reviewed} onChange={(event) => onReview(event.target.checked)} /> I reviewed this message and approve sending it to this customer</label>
        <button className="studio-secondary" type="submit" disabled={busy || sent || !reviewed || !emailEnabled}>{sent ? 'Email sent' : busy ? 'Sending…' : 'Send email'} <Send size={15} /></button>
      </form>}
    </section>
  </section>;
}

export default function OwnerStudio({ onClose, onProductsChange, onContentChange, onSiteStatusChange, onImageSettingsChange, onShippingChargeChange }: Props) {
  const [key, setKey] = useState('');
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentAlerts, setPaymentAlerts] = useState<PaymentAlert[]>([]);
  const [proofReviewOrders, setProofReviewOrders] = useState<PaymentProofReview[]>([]);
  const [paymentAlertHistory, setPaymentAlertHistory] = useState<PaymentAlertHistory[]>([]);
  const [paymentHistorySearch, setPaymentHistorySearch] = useState('');
  const [gmailAlertsConfigured, setGmailAlertsConfigured] = useState(false);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [content, setContent] = useState<Content>(emptyContent);
  const [integrations, setIntegrations] = useState<IntegrationStatus | null>(null);
  const [payuSettings, setPayuSettings] = useState<PayUSettingsStatus | null>(null);
  const [activePaymentProvider, setActivePaymentProvider] = useState('payu');
  const [payuForm, setPayuForm] = useState<PayUSettingsForm>({ merchantKey: '', merchantSalt: '', mode: 'test', callbackUrl: 'https://www.ahuzawear.com/api/payments/payu/callback', webhookUrl: 'https://www.ahuzawear.com/api/payments/payu/webhook', paymentLink: '' });
  const [editingPayU, setEditingPayU] = useState(false);
  const [emailOrderId, setEmailOrderId] = useState('');
  const [emailKind, setEmailKind] = useState<EmailKind>('thank_you');
  const [emailDraft, setEmailDraft] = useState<EmailDraft | null>(null);
  const [emailReviewed, setEmailReviewed] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [draft, setDraft] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [chat, setChat] = useState<{ role: 'owner' | 'assistant'; text: string }[]>([]);
  const [pendingAgentAction, setPendingAgentAction] = useState<AgentAction | null>(null);
  const [caption, setCaption] = useState('');
  const [socialProductId, setSocialProductId] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [sitePublished, setSitePublished] = useState(true);
  const [shippingCharge, setShippingCharge] = useState('');
  const [imageSettings, setImageSettings] = useState<ImageSettings | null>(null);
  const [maxUploadMb, setMaxUploadMb] = useState(10);
  const [imagesPending, setImagesPending] = useState(false);
  const paymentProofPreviewUrls = useRef(new Set<string>());

  useEffect(() => {
    const activeUrls = new Set(orders.flatMap((order) => order.paymentProofPreviewUrl ? [order.paymentProofPreviewUrl] : []));
    for (const url of paymentProofPreviewUrls.current) {
      if (!activeUrls.has(url)) {
        URL.revokeObjectURL(url);
        paymentProofPreviewUrls.current.delete(url);
      }
    }
  }, [orders]);

  useEffect(() => () => {
    for (const url of paymentProofPreviewUrls.current) URL.revokeObjectURL(url);
    paymentProofPreviewUrls.current.clear();
  }, []);

  function notify(text: string) { setMessage(text); setError(''); window.setTimeout(() => setMessage(''), 3500); }
  function fail(reason: unknown) { setError(reason instanceof Error ? reason.message : 'Something went wrong'); setMessage(''); }

  async function loadDashboard(ownerKey: string) {
    setLoading(true);
    setError('');
    try {
      const [analyticsResult, inventoryResult, ordersResult, paymentAlertsResult, proofQueueResult, supportResult, contentResult, integrationResult, siteStatusResult, imageSettingsResult, payuResult] = await Promise.all([
        ownerRequest<{ analytics?: Analytics } & Analytics>(ownerKey, '/api/owner/analytics'),
        ownerRequest<{ products: Product[] }>(ownerKey, '/api/owner/inventory'),
        ownerRequest<{ orders: Order[] }>(ownerKey, '/api/owner/orders'),
        ownerRequest<PaymentAlertsResponse>(ownerKey, '/api/owner/payment-alerts'),
        ownerRequest<{ proofOrders: PaymentProofReview[] }>(ownerKey, '/api/owner/payment-review-queue'),
        ownerRequest<{ tickets: SupportTicket[] }>(ownerKey, '/api/owner/support-tickets'),
        ownerRequest<{ content: Content; shippingChargeAmount: number }>(ownerKey, '/api/owner/content'),
        ownerRequest<{ integrations: IntegrationStatus }>(ownerKey, '/api/owner/integrations'),
        ownerRequest<{ published: boolean }>(ownerKey, '/api/owner/site-status'),
        ownerRequest<{ imageSettings: ImageSettings; maxUploadMb: number }>(ownerKey, '/api/owner/image-settings'),
        ownerRequest<{ settings: PayUSettingsStatus; activeProvider: string }>(ownerKey, '/api/owner/payment-provider/payu'),
      ]);
      setImageSettings(imageSettingsResult.imageSettings);
      setMaxUploadMb(imageSettingsResult.maxUploadMb);
      setAnalytics('analytics' in analyticsResult ? analyticsResult.analytics || null : analyticsResult);
      setProducts(inventoryResult.products);
      onProductsChange(inventoryResult.products);
      setOrders(ordersResult.orders);
      setPaymentAlerts(paymentAlertsResult.alerts);
      setProofReviewOrders(proofQueueResult.proofOrders);
      setPaymentAlertHistory(paymentAlertsResult.history);
      setGmailAlertsConfigured(paymentAlertsResult.configured);
      setEmailOrderId((current) => current || ordersResult.orders.find((order) => ['paid', 'shipped', 'delivered'].includes(order.status))?.id || '');
      setSupportTickets(supportResult.tickets);
      setContent(contentResult.content);
      setShippingCharge((contentResult.shippingChargeAmount / 100).toFixed(2));
      onShippingChargeChange(contentResult.shippingChargeAmount);
      onContentChange(contentResult.content);
      setSitePublished(siteStatusResult.published);
      onSiteStatusChange(siteStatusResult.published);
      setIntegrations(integrationResult.integrations);
      setPayuSettings(payuResult.settings);
      setActivePaymentProvider(payuResult.activeProvider);
      setPayuForm({
        merchantKey: '',
        merchantSalt: '',
        mode: payuResult.settings.mode,
        callbackUrl: payuResult.settings.callbackUrl,
        webhookUrl: payuResult.settings.webhookUrl,
        paymentLink: payuResult.settings.paymentLink || '',
      });
      setEditingPayU(!payuResult.settings.configured);
      setReady(true);
      setSocialProductId(inventoryResult.products.find((product) => product.active)?.id || '');
    } catch (reason) { fail(reason); }
    finally { setLoading(false); }
  }

  async function refreshOrders(ownerKey: string) {
    try {
      const [ordersResult, alertsResult, proofQueueResult] = await Promise.all([
        ownerRequest<{ orders: Order[] }>(ownerKey, '/api/owner/orders'),
        ownerRequest<PaymentAlertsResponse>(ownerKey, '/api/owner/payment-alerts'),
        ownerRequest<{ proofOrders: PaymentProofReview[] }>(ownerKey, '/api/owner/payment-review-queue'),
      ]);
      setOrders(ordersResult.orders);
      setPaymentAlerts(alertsResult.alerts);
      setProofReviewOrders(proofQueueResult.proofOrders);
      setPaymentAlertHistory(alertsResult.history);
      setGmailAlertsConfigured(alertsResult.configured);
    } catch (reason) { fail(reason); }
  }

  useEffect(() => {
    if (!ready || !key) return;
    const timer = window.setInterval(() => void refreshOrders(key), 10000);
    return () => window.clearInterval(timer);
  }, [ready, key]);

  async function toggleSitePublication() {
    setBusyAction(true);
    try {
      const published = !sitePublished;
      const result = await ownerRequest<{ published: boolean }>(key, '/api/owner/site-status', {
        method: 'PATCH',
        body: JSON.stringify({ published }),
      });
      setSitePublished(result.published);
      onSiteStatusChange(result.published);
      notify(result.published
        ? 'Storefront is live Visitors can browse and place orders'
        : 'Storefront unpublished Visitors now see the maintenance page; Owner Studio remains available');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!key.trim()) return;
    await loadDashboard(key.trim());
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || busyAction) return;
    if (imagesPending) { fail(new Error('Wait for image uploads to finish, or remove failed uploads, before saving')); return; }
    setBusyAction(true);
    try {
      const { images, mainImageId, ...rest } = draft;
      const payload = { ...rest, ...(images?.length ? { images: images.map((image) => image.id), mainImageId: mainImageId || images[0]?.id } : {}), ...(draft.bulletPoints ? { bulletPoints: draft.bulletPoints.map((point) => point.trim()).filter(Boolean) } : {}), ghostMannequin: { ...draft.ghostMannequin, tags: (draft.ghostMannequin.tags || []).filter(Boolean) } };
      const result = await ownerRequest<{ product: Product }>(key, isNew ? '/api/owner/inventory' : `/api/owner/inventory/${draft.id}`, { method: isNew ? 'POST' : 'PATCH', body: JSON.stringify(payload) });
      setProducts((current) => isNew ? [...current, result.product] : current.map((item) => item.id === result.product.id ? result.product : item));
      setDraft(result.product);
      setIsNew(false);
      notify(isNew ? 'Product added to the catalog' : 'Product changes saved');
      void loadDashboard(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function deleteProduct() {
    if (!draft || isNew || busyAction) return;
    if (!window.confirm(`Delete "${draft.name}" from the catalog? Products in order history will be archived and their stock set to zero.`)) return;
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ deleted: boolean; archived: boolean; product?: Product }>(key, `/api/owner/inventory/${draft.id}`, { method: 'DELETE' });
      const nextProducts = result.archived && result.product
        ? products.map((product) => product.id === result.product!.id ? result.product! : product)
        : products.filter((product) => product.id !== draft.id);
      setProducts(nextProducts);
      onProductsChange(nextProducts);
      setDraft(result.product || null);
      setIsNew(false);
      notify(result.archived ? 'Product archived to preserve order history; stock set to zero' : 'Product deleted from the catalog');
      void loadDashboard(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function saveImageSettings(next: ImageSettings) {
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ imageSettings: ImageSettings }>(key, '/api/owner/image-settings', { method: 'PUT', body: JSON.stringify(next) });
      setImageSettings(result.imageSettings); onImageSettingsChange(result.imageSettings); notify('Image settings saved');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function uploadContentImage(field: 'heroImageUrl' | 'storyImageUrl' | 'brandLogoUrl', event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { fail(new Error('Choose a JPG, PNG or WebP image')); return; }
    setUploadingField(field);
    try {
      const response = await fetch('/api/owner/images', { method: 'POST', headers: { 'Content-Type': file.type, 'X-Owner-Key': key, 'X-File-Name': encodeURIComponent(file.name) }, body: file });
      const payload = removeSentenceFullStops(await response.json().catch(() => ({})) as { image?: { url: string }; error?: string });
      if (!response.ok || !payload.image) throw new Error(payload.error || 'Upload failed Please retry');
      setContent((current) => ({ ...current, [field]: payload.image!.url }));
      notify('Image uploaded Click Publish to show it on the storefront');
    } catch (reason) { fail(reason); }
    finally { setUploadingField(null); }
  }

  async function uploadMappedImage(group: 'circleImages' | 'bannerImages', name: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { fail(new Error('Choose a JPG, PNG or WebP image')); return; }
    setUploadingField(`${group}:${name}`);
    try {
      const response = await fetch('/api/owner/images', { method: 'POST', headers: { 'Content-Type': file.type, 'X-Owner-Key': key, 'X-File-Name': encodeURIComponent(file.name) }, body: file });
      const payload = removeSentenceFullStops(await response.json().catch(() => ({})) as { image?: { url: string }; error?: string });
      if (!response.ok || !payload.image) throw new Error(payload.error || 'Upload failed Please retry');
      setContent((current) => ({ ...current, [group]: { ...(current[group] || {}), [name]: payload.image!.url } }));
      notify('Image uploaded Click Publish to show it on the storefront');
    } catch (reason) { fail(reason); }
    finally { setUploadingField(null); }
  }

  function resetMappedImage(group: 'circleImages' | 'bannerImages', name: string) {
    setContent((current) => ({ ...current, [group]: { ...(current[group] || {}), [name]: '' } }));
  }

  async function saveContent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploadingField) { fail(new Error('Wait for the image upload to finish before publishing')); return; }
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ content: Content }>(key, '/api/owner/content', { method: 'PATCH', body: JSON.stringify(content) });
      setContent(result.content); onContentChange(result.content); notify('Storefront content published');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function deleteOrder(order: Order) {
    if (!window.confirm(`Permanently delete order ${order.id.slice(0, 8)} for ${order.shippingAddress.name}? This cannot be undone.`)) return;
    setBusyAction(true);
    try {
      await ownerRequest<unknown>(key, `/api/owner/orders/${encodeURIComponent(order.id)}`, { method: 'DELETE' });
      setOrders((current) => current.filter((entry) => entry.id !== order.id)); notify('Order deleted');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function updateOrder(order: Order, status: string) {
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ order: Order }>(key, `/api/owner/orders/${order.id}/status`, { method: 'PATCH', body: JSON.stringify({ status, trackingNumber: order.trackingNumber, trackingUrl: order.trackingUrl }) });
      setOrders((current) => current.map((entry) => entry.id === order.id ? result.order : entry)); notify(`Order marked ${status}`);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function confirmUpiPaid(order: Order) {
    const reference = window.prompt(`Check your bank statement for ${money(order.amount / 100)} for order ${order.id}. Enter the bank transaction reference only after verifying the credit:`);
    if (reference === null) return;
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ order: Order }>(key, `/api/owner/orders/${encodeURIComponent(order.id)}/confirm-upi-payment`, { method: 'PATCH', body: JSON.stringify({ transactionReference: reference.trim() }) });
      setOrders((current) => current.map((entry) => entry.id === order.id ? result.order : entry));
      notify('UPI payment confirmed; the customer confirmation email is queued');
      void loadDashboard(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function savePayUConfiguration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ settings: PayUSettingsStatus; activeProvider: string }>(key, '/api/owner/payment-provider/payu', {
        method: 'PUT',
        body: JSON.stringify(payuForm),
      });
      setPayuSettings(result.settings);
      setActivePaymentProvider(result.activeProvider);
      setPayuForm((current) => ({ ...current, merchantKey: '', merchantSalt: '' }));
      setEditingPayU(false);
      notify('PayU settings saved securely');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function removePayUConfiguration() {
    if (!window.confirm('Remove PayU credentials? New UPI checkout and verification of existing PayU orders will be unavailable until credentials are restored.')) return;
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ deleted: boolean; activeProvider: string }>(key, '/api/owner/payment-provider/payu', { method: 'DELETE' });
      if (!result.deleted) throw new Error('PayU settings were not removed');
      setPayuSettings((current) => current ? { ...current, configured: false, hasMerchantKey: false, hasMerchantSalt: false, managedInOwnerStudio: true } : current);
      setActivePaymentProvider(result.activeProvider);
      setPayuForm((current) => ({ ...current, merchantKey: '', merchantSalt: '' }));
      setEditingPayU(true);
      notify('PayU credentials removed; UPI checkout and PayU verification are unavailable');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function saveShippingCharge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(shippingCharge.trim());
    if (!match) { fail(new Error('Enter a valid shipping charge with at most two decimal places.')); return; }
    const amount = Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ shippingChargeAmount: number }>(key, '/api/owner/shipping-charge', { method: 'PUT', body: JSON.stringify({ shippingChargeAmount: amount }) });
      setShippingCharge((result.shippingChargeAmount / 100).toFixed(2));
      onShippingChargeChange(result.shippingChargeAmount);
      notify('Shipping charge updated for new orders');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function togglePaymentProof(order: Order) {
    if (order.paymentProofPreviewUrl) {
      setOrders((current) => current.map((entry) => entry.id === order.id ? { ...entry, paymentProofPreviewUrl: undefined } : entry));
      return;
    }
    setBusyAction(true);
    try {
      const response = await fetch(`/api/owner/orders/${encodeURIComponent(order.id)}/payment-proof`, { headers: { 'X-Owner-Key': key } });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error || 'Could not load the payment screenshot');
      }
      const previewUrl = URL.createObjectURL(await response.blob());
      paymentProofPreviewUrls.current.add(previewUrl);
      setOrders((current) => current.map((entry) => entry.id === order.id ? { ...entry, paymentProofPreviewUrl: previewUrl } : entry));
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function confirmBankAlert(alert: PaymentAlert, order: PaymentAlert['candidates'][number]) {
    if (!window.confirm(`First verify this ${money(alert.amount / 100)} credit and UTR ${alert.transactionReference} in your bank statement. Only continue if the credit belongs to order ${order.id}.`)) return;
    setBusyAction(true);
    try {
      await ownerRequest<{ order: Order }>(key, `/api/owner/payment-alerts/${encodeURIComponent(alert.id)}/orders/${encodeURIComponent(order.id)}/confirm`, { method: 'PATCH' });
      setPaymentAlerts((current) => current.filter((entry) => entry.id !== alert.id));
      notify('Bank credit verified; payment confirmation email is queued');
      void loadDashboard(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function dismissBankAlert(alert: PaymentAlert) {
    setBusyAction(true);
    try {
      await ownerRequest<unknown>(key, `/api/owner/payment-alerts/${encodeURIComponent(alert.id)}/dismiss`, { method: 'PATCH' });
      setPaymentAlerts((current) => current.filter((entry) => entry.id !== alert.id));
      notify('Payment alert dismissed');
      await refreshOrders(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function markCodPaid(order: Order) {
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ order: Order }>(key, `/api/owner/orders/${encodeURIComponent(order.id)}/cod-payment`, { method: 'PATCH', body: JSON.stringify({ status: 'paid' }) });
      setOrders((current) => current.map((entry) => entry.id === order.id ? result.order : entry));
      notify('Cash collection recorded COD payment marked paid');
      void loadDashboard(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function resolveReturn(order: Order, status: 'approved' | 'rejected') {
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ order: Order }>(key, `/api/owner/orders/${order.id}/return`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setOrders((current) => current.map((entry) => entry.id === order.id ? result.order : entry)); notify(`Return request ${status}`);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function askAssistant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = new FormData(event.currentTarget).get('message')?.toString().trim() || '';
    if (!prompt) return;
    setChat((current) => [...current, { role: 'owner', text: prompt }]); event.currentTarget.reset(); setBusyAction(true);
    try {
      const result = await ownerRequest<{ reply: string; action?: AgentAction }>(key, '/api/owner/chat', { method: 'POST', body: JSON.stringify({ message: prompt }) });
      setChat((current) => [...current, { role: 'assistant', text: result.reply }]);
      setPendingAgentAction(result.action || null);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function approveAgentAction() {
    if (!pendingAgentAction) return;
    setBusyAction(true);
    try {
      if (pendingAgentAction.type === 'draft_email') {
        const action = pendingAgentAction;
        const result = await ownerRequest<Omit<EmailDraft, 'orderId' | 'kind'>>(key, '/api/owner/email-agent/draft', {
          method: 'POST', body: JSON.stringify({ orderId: action.orderId, kind: action.kind }),
        });
        setEmailOrderId(action.orderId);
        setEmailKind(action.kind);
        setEmailDraft({ ...result, orderId: action.orderId, kind: action.kind });
        setEmailReviewed(false);
        setEmailSent(false);
        setPendingAgentAction(null);
        setTab('email');
        notify('Email draft prepared Review it before sending');
        return;
      }
      const result = await ownerRequest<{ completed: boolean; message: string }>(key, '/api/owner/agent/execute', {
        method: 'POST', body: JSON.stringify({ action: pendingAgentAction }),
      });
      setChat((current) => [...current, { role: 'assistant', text: result.message }]);
      setPendingAgentAction(null);
      notify(result.message);
      void loadDashboard(key);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function generateCaption() {
    if (!socialProductId) return;
    setBusyAction(true);
    try { const result = await ownerRequest<{ caption: string }>(key, '/api/owner/social-post', { method: 'POST', body: JSON.stringify({ productId: socialProductId }) }); setCaption(result.caption); }
    catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function generateCustomerEmail() {
    if (!emailOrderId) return;
    setBusyAction(true);
    try {
      const result = await ownerRequest<Omit<EmailDraft, 'orderId' | 'kind'>>(key, '/api/owner/email-agent/draft', {
        method: 'POST', body: JSON.stringify({ orderId: emailOrderId, kind: emailKind }),
      });
      setEmailDraft({ ...result, orderId: emailOrderId, kind: emailKind });
      setEmailReviewed(false);
      setEmailSent(false);
      notify('AI email draft is ready for review');
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function sendCustomerEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!emailDraft || !emailReviewed || emailSent) return;
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ sent: boolean; to: string }>(key, '/api/owner/email-agent/send', {
        method: 'POST',
        body: JSON.stringify({ orderId: emailDraft.orderId, kind: emailDraft.kind, subject: emailDraft.subject, body: emailDraft.body }),
      });
      setEmailSent(true);
      notify(`Email sent to ${result.to}`);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  async function resolveSupportTicket(ticket: SupportTicket) {
    setBusyAction(true);
    try {
      const result = await ownerRequest<{ ticket: SupportTicket }>(key, `/api/owner/support-tickets/${encodeURIComponent(ticket.id)}`, {
        method: 'PATCH', body: JSON.stringify({ status: 'resolved' }),
      });
      setSupportTickets((current) => current.map((entry) => entry.id === ticket.id ? result.ticket : entry));
      notify(`Support ticket ${ticket.id} resolved`);
    } catch (reason) { fail(reason); }
    finally { setBusyAction(false); }
  }

  function patchDraft<K extends keyof Product>(field: K, value: Product[K]) { setDraft((current) => current ? { ...current, [field]: value } : current); }

  function generateDraftDescription() {
    if (!draft) return;
    const description = generateProductDescription(draft);
    if (!description) { fail(new Error('Enter product-specific details before generating a description')); return; }
    patchDraft('description', description);
    notify('Description drafted from entered product facts Review it before saving');
  }

  return <div className="studio-shell">
    <header className="studio-topbar" id="top"><a className="studio-brand" href="#top">AHUZAH<span></span><small>OWNER STUDIO</small></a><div className="studio-top-actions"><span className={ready ? 'studio-connection connected' : 'studio-connection'}>{ready ? 'Connected' : 'Private workspace'}</span><button className="studio-icon-button" type="button" onClick={onClose} aria-label="Close Owner Studio"><X size={19} /></button></div></header>
    {!ready ? <main className="studio-gate"><div className="studio-gate-mark"><Settings2 size={20} /></div><p className="studio-eyebrow">AHUZAH · Private</p><h1>Owner Studio</h1><p>Manage the storefront, catalog, orders, and marketing from one workspace</p><form onSubmit={(event) => void unlock(event)}><label>Owner access key<input type="password" value={key} onChange={(event) => setKey(event.target.value)} autoComplete="current-password" placeholder="Enter OWNER_API_KEY" required /></label><button className="studio-primary" disabled={loading}>{loading ? <LoaderCircle className="spin" size={16} /> : null}Open studio <ArrowLeft size={15} /></button></form>{error && <p className="studio-error" role="alert">{error}</p>}<small>The key stays in memory and is cleared when this view closes</small></main> : <div className="studio-layout">
      <aside className="studio-sidebar"><p className="studio-eyebrow">Workspace</p><nav>{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={17} /><span>{label}</span>{id === 'products' && analytics?.lowStock.length ? <b>{analytics.lowStock.length}</b> : null}</button>)}</nav><div className="studio-sidebar-bottom"><span className="studio-live-dot" /> Store API online <button onClick={() => { setReady(false); setKey(''); }}>Lock studio</button></div></aside>
      <main className="studio-main"><div className="studio-page-heading"><div><p className="studio-eyebrow">AHUZAH / {tabs.find((item) => item.id === tab)?.label}</p><h1>{tabs.find((item) => item.id === tab)?.label}</h1></div><div className="studio-page-actions"><span className={`site-publication-state ${sitePublished ? 'is-published' : 'is-unpublished'}`}><span />{sitePublished ? 'Published' : 'Unpublished'}</span><button className={sitePublished ? 'studio-unpublish-button' : 'studio-publish-button'} onClick={() => void toggleSitePublication()} disabled={busyAction}>{busyAction ? 'Updating…' : sitePublished ? 'Unpublish site' : 'Publish site'}</button><button className="studio-refresh" onClick={() => void loadDashboard(key)} disabled={loading}><LoaderCircle size={15} className={loading ? 'spin' : ''} /> Refresh</button>{tab === 'products' && draft && !isNew && <button className="studio-delete-product" type="button" onClick={() => void deleteProduct()} disabled={busyAction} aria-label={`Delete ${draft.name}`} title={`Delete ${draft.name}`}><Trash2 size={15} /> Delete product</button>}</div></div>
        {message && <div className="studio-flash success"><Check size={16} />{message}</div>}{error && <div className="studio-flash error">{error}</div>}
        {tab === 'email' && <EmailAgentPanel orders={orders} emailEnabled={Boolean(integrations?.email)} selectedOrderId={emailOrderId} kind={emailKind} draft={emailDraft} reviewed={emailReviewed} sent={emailSent} busy={busyAction} onSelectOrder={(orderId) => { setEmailOrderId(orderId); setEmailDraft(null); setEmailReviewed(false); setEmailSent(false); }} onSelectKind={(kind) => { setEmailKind(kind); setEmailDraft(null); setEmailReviewed(false); setEmailSent(false); }} onGenerate={() => void generateCustomerEmail()} onDraftChange={(field, value) => setEmailDraft((current) => current ? { ...current, [field]: value } : current)} onReview={setEmailReviewed} onSend={(event) => void sendCustomerEmail(event)} />}
        {tab === 'overview' && <section className="studio-section"><div className="studio-metric-grid"><article><span>Paid revenue</span><strong>{money(analytics?.paidRevenue || 0)}</strong><small>Confirmed orders</small></article><article><span>Orders</span><strong>{analytics?.orderCount || 0}</strong><small>All order states</small></article><article><span>Live products</span><strong>{products.filter((product) => product.active).length}</strong><small>{products.length} in catalog</small></article><article className={(analytics?.lowStock.length || 0) > 0 ? 'metric-alert' : ''}><span>Low stock</span><strong>{analytics?.lowStock.length || 0}</strong><small>Fewer than 5 units</small></article></div><div className="studio-overview-grid"><section className="studio-panel"><div className="studio-panel-heading"><h2>Needs attention</h2><button onClick={() => setTab('products')}>Manage stock</button></div>{analytics?.lowStock.length ? analytics.lowStock.map((item) => <div className="studio-list-row" key={item.id}><div><strong>{item.name}</strong><small>{item.sku}</small></div><b className="stock-alert">{item.stock} left</b></div>) : <p className="studio-muted">No products are below the low-stock threshold</p>}</section><section className="studio-panel"><div className="studio-panel-heading"><h2>Recent orders</h2><button onClick={() => setTab('orders')}>View all</button></div>{orders.slice(0, 5).map((order) => <div className="studio-list-row" key={order.id}><div><strong>{order.shippingAddress.name}</strong><small>{order.id.slice(0, 8)} · {new Date(order.createdAt).toLocaleDateString()}</small></div><span className={`order-status status-${order.status}`}>{order.status.replaceAll('_', ' ')}</span></div>)}{orders.length === 0 && <p className="studio-muted">Orders will appear here after checkout</p>}</section></div><section className="studio-panel"><div className="studio-panel-heading"><h2>Store activity</h2><span>Recent tracked events</span></div><div className="event-chips">{Object.entries(analytics?.eventCounts || {}).map(([name, count]) => <span key={name}>{name.replaceAll('_', ' ')} <b>{count}</b></span>)}</div></section></section>}
        {tab === 'products' && <section className="studio-section studio-product-layout">
          <div className="studio-panel studio-product-list"><div className="studio-panel-heading"><h2>Catalog</h2><button className="studio-add" onClick={() => { setDraft(initialProduct()); setIsNew(true); }}><Plus size={15} /> Add product</button></div>{products.map((product) => <button key={product.id} className={`studio-product-row ${draft?.id === product.id && !isNew ? 'selected' : ''}`} onClick={() => { setDraft(structuredClone(product)); setIsNew(false); }}><img src={product.imageUrl} alt="" /><span><strong>{product.name}</strong><small>{product.sku} · {product.category}</small></span><span className={product.stock < 5 ? 'stock-alert' : ''}>{product.stock} in stock</span></button>)}</div>
          <form className="studio-panel studio-editor" onSubmit={(event) => void saveProduct(event)}>
            <div className="studio-panel-heading"><div><h2>{isNew ? 'New product' : draft?.name || 'Product editor'}</h2><span>Changes publish to the live catalog</span></div>{draft ? <label className="studio-status">Status<select value={draft.active ? 'published' : 'unpublished'} onChange={(event) => patchDraft('active', event.target.value === 'published')}><option value="published">Published</option><option value="unpublished">Unpublished</option></select></label> : null}</div>
            {draft ? <><div className="studio-form-grid">
              <label className="wide">Product name<input value={draft.name} onChange={(event) => patchDraft('name', event.target.value)} maxLength={120} required /></label>
              <label className="wide">Description<textarea value={draft.description} onChange={(event) => patchDraft('description', event.target.value)} maxLength={1000} required /></label>
              <div className="wide studio-copy-actions"><button className="studio-secondary" type="button" onClick={generateDraftDescription}><Sparkles size={15} /> Build description from product details</button><small>Uses only the facts entered below and preserves your introduction. Review the draft before saving.</small></div>
              <label>Fabric<input value={draft.fabric || ''} onChange={(event) => patchDraft('fabric', event.target.value)} maxLength={200} /></label>
              <label>Colour<input value={draft.color || ''} onChange={(event) => patchDraft('color', event.target.value)} maxLength={200} /></label>
              <label>Pattern<input value={draft.pattern || ''} onChange={(event) => patchDraft('pattern', event.target.value)} maxLength={200} /></label>
              <label>Fit<input value={draft.fit || ''} onChange={(event) => patchDraft('fit', event.target.value)} maxLength={200} /></label>
              <label>Style<input value={draft.style || ''} onChange={(event) => patchDraft('style', event.target.value)} maxLength={200} /></label>
              <label>Occasion / use<input value={draft.occasion || ''} onChange={(event) => patchDraft('occasion', event.target.value)} maxLength={200} /></label>
              <label className="wide">Care instructions<input value={draft.careInstructions || ''} onChange={(event) => patchDraft('careInstructions', event.target.value)} maxLength={200} /></label>
              <label className="wide">Specifications / components<input value={draft.components || ''} onChange={(event) => patchDraft('components', event.target.value)} maxLength={200} /></label>
              <label className="wide">Bullet points (one per line, up to 10)<textarea value={(draft.bulletPoints || []).join('\n')} onChange={(event) => patchDraft('bulletPoints', event.target.value.split('\n'))} rows={4} maxLength={3009} /></label>
              <label>Price (selling price, INR)<input type="number" min="1" max="10000000" step="1" value={draft.price || ''} onChange={(event) => patchDraft('price', Number(event.target.value))} required /></label><label>Category<input value={draft.category} onChange={(event) => patchDraft('category', event.target.value)} maxLength={80} required /></label><label>Product code / SKU<input value={draft.sku} onChange={(event) => patchDraft('sku', event.target.value)} maxLength={80} required /></label><label>Stock quantity<input type="number" min="0" max="100000" step="1" value={draft.stock} onChange={(event) => patchDraft('stock', Number(event.target.value))} required /></label>
              <label>Availability<select value={draft.stockStatus || 'in_stock'} onChange={(event) => patchDraft('stockStatus', event.target.value as ProductStockStatus)}><option value="in_stock">In Stock</option><option value="sold_out">Sold Out</option><option value="limited_stock">Limited Stock</option></select></label>
              <label>Discount<select value={draft.discountPercent ? 'percentage' : 'none'} onChange={(event) => patchDraft('discountPercent', event.target.value === 'percentage' ? (draft.discountPercent || 20) : 0)}><option value="none">No discount</option><option value="percentage">Percentage discount</option></select></label>
              {draft.discountPercent ? <label>Custom discount percentage<input type="number" min="1" max="99" step="1" value={draft.discountPercent} onChange={(event) => patchDraft('discountPercent', Number(event.target.value))} /></label> : null}
              <div className="wide studio-product-preview" aria-live="polite"><strong>Customer preview</strong><span>Availability: {productStockStatus(draft).replaceAll('_', ' ')}</span>{productPricing(draft.price, draft.discountPercent) ? <span>MRP <del>{money(productPricing(draft.price, draft.discountPercent)!.mrp)}</del> · Selling price {money(draft.price)} · Save {draft.discountPercent}%</span> : <span>Selling price {money(draft.price || 0)} · No discount</span>}</div>
              <div className="wide"><AvailableSizes sizes={draft.sizes || []} onChange={(sizes) => patchDraft('sizes', sizes)} /></div><div className="wide"><ProductImageManager ownerKey={key} images={draft.images || []} mainImageId={draft.mainImageId} legacyUrl={draft.imageUrl} maxMb={maxUploadMb} onChange={(images, mainImageId) => setDraft((current) => current ? { ...current, images, mainImageId } : current)} onPendingChange={setImagesPending} onMessage={notify} /></div>
              <label className="wide">Ghost mannequin image URL<input type="url" value={draft.ghostMannequin.imageUrl || ''} onChange={(event) => patchDraft('ghostMannequin', { ...draft.ghostMannequin, imageUrl: event.target.value })} placeholder="Optional HTTPS image URL" /></label><label className="wide">Ghost mannequin tags<input value={draft.ghostMannequin.tags.join(', ')} onChange={(event) => patchDraft('ghostMannequin', { ...draft.ghostMannequin, tags: event.target.value.split(',').map((tag) => tag.trim()) })} placeholder="relaxed fit, cotton, front view" /></label><label className="wide">Display background<input value={draft.ghostMannequin.background || ''} onChange={(event) => patchDraft('ghostMannequin', { ...draft.ghostMannequin, background: event.target.value })} placeholder="#f4f1e9" /></label>
            </div><div className="studio-product-actions"><button className="studio-primary" disabled={busyAction || imagesPending}>{busyAction ? 'Saving…' : imagesPending ? 'Uploading images…' : isNew ? 'Create product' : 'Save product'} <Check size={15} /></button></div></> : <p className="studio-muted studio-editor-empty">Choose a product to edit or add a new listing</p>}
          </form>
        </section>}
        {tab === 'imageSettings' && imageSettings && <ImageSettingsPanel settings={imageSettings} maxUploadMb={maxUploadMb} busy={busyAction} onSave={saveImageSettings} />}
        {tab === 'content' && <><section className="studio-panel"><h3>Shipping charge</h3><p>Applies to new orders below ₹2,500. Orders of ₹2,500 or more have free shipping.</p><form className="studio-form-grid" onSubmit={(event) => void saveShippingCharge(event)}><label>Shipping charge (INR)<input type="number" min="0" max="100000" step="0.01" value={shippingCharge} onChange={(event) => setShippingCharge(event.target.value)} required /></label><div><button className="studio-primary" type="submit" disabled={busyAction}>{busyAction ? 'Saving…' : 'Save shipping charge'}</button></div></form></section><StorefrontSearch /></>}
        {tab === 'content' && <form className="studio-section studio-content-form" onSubmit={(event) => void saveContent(event)}><section className="studio-panel"><div className="studio-panel-heading"><div><h2>Announcement bar</h2><span>Short message above the navigation</span></div><Megaphone size={18} /></div><label>Announcement text<input value={content.announcement} onChange={(event) => setContent({ ...content, announcement: event.target.value })} maxLength={200} required /></label></section><section className="studio-panel"><div className="studio-panel-heading"><div><h2>Homepage hero</h2><span>Primary campaign image and copy</span></div><Image size={18} /></div><div className="studio-form-grid"><label>Eyebrow<input value={content.heroEyebrow} onChange={(event) => setContent({ ...content, heroEyebrow: event.target.value })} maxLength={120} required /></label><label>Headline<input value={content.heroTitle} onChange={(event) => setContent({ ...content, heroTitle: event.target.value })} maxLength={120} required /></label><label className="wide">Supporting text<textarea value={content.heroDescription} onChange={(event) => setContent({ ...content, heroDescription: event.target.value })} maxLength={500} required /></label><div className="wide content-upload"><span>Hero image</span><label className="studio-secondary upload-trigger">{uploadingField === 'heroImageUrl' ? 'Uploading…' : content.heroImageUrl ? 'Replace image' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingField !== null} onChange={(event) => void uploadContentImage('heroImageUrl', event)} /></label><small>JPG, PNG or WebP from your gallery or computer Click Publish to save</small></div></div>{content.heroImageUrl && <img className="studio-image-preview" src={content.heroImageUrl} alt="Hero image preview" />}</section><section className="studio-panel"><div className="studio-panel-heading"><div><h2>Our approach</h2><span>Story panel below the collection</span></div><Image size={18} /></div><div className="studio-form-grid"><label>Headline<input value={content.storyHeading} onChange={(event) => setContent({ ...content, storyHeading: event.target.value })} maxLength={120} required /></label><label className="wide">Story text<textarea value={content.storyBody} onChange={(event) => setContent({ ...content, storyBody: event.target.value })} maxLength={500} required /></label><div className="wide content-upload"><span>Story image</span><label className="studio-secondary upload-trigger">{uploadingField === 'storyImageUrl' ? 'Uploading…' : content.storyImageUrl ? 'Replace image' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingField !== null} onChange={(event) => void uploadContentImage('storyImageUrl', event)} /></label><small>JPG, PNG or WebP from your gallery or computer Click Publish to save</small></div></div>{content.storyImageUrl && <img className="studio-image-preview story-preview" src={content.storyImageUrl} alt="Story image preview" />}</section><section className="studio-panel"><div className="studio-panel-heading"><div><h2>Category circles</h2><span>Round images under "Shop by category" Edit the name to fix spelling, and upload a photo or the first product image is used</span></div><Image size={18} /></div><div className="studio-slot-grid">{circleLabels.map((label) => { const url = content.circleImages?.[label]; const busy = uploadingField === `circleImages:${label}`; return <div className="studio-slot" key={label}><span className="studio-slot-circle">{url ? <img src={url} alt={`${label} circle preview`} /> : <em>Default</em>}</span><label className="studio-slot-name"><span className="sr-only">Display name for {label}</span><input value={content.circleLabels?.[label] ?? label} maxLength={40} onChange={(event) => setContent({ ...content, circleLabels: { ...(content.circleLabels || {}), [label]: event.target.value } })} /></label><label className="studio-secondary upload-trigger">{busy ? 'Uploading…' : url ? 'Replace' : 'Upload'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingField !== null} onChange={(event) => void uploadMappedImage('circleImages', label, event)} /></label>{url && <button type="button" className="studio-link-button" onClick={() => resetMappedImage('circleImages', label)}>Use default</button>}</div>; })}</div></section><section className="studio-panel"><div className="studio-panel-heading"><div><h2>Campaign banners</h2><span>Extra homepage slides The main hero image is set above</span></div><Image size={18} /></div><div className="studio-slot-grid studio-slot-wide">{bannerSlots.map((slot) => { const url = content.bannerImages?.[slot.key]; const busy = uploadingField === `bannerImages:${slot.key}`; return <div className="studio-slot" key={slot.key}><span className="studio-slot-banner">{url ? <img src={url} alt={`${slot.label} preview`} /> : <em>Default</em>}</span><strong>{slot.label}</strong><label className="studio-secondary upload-trigger">{busy ? 'Uploading…' : url ? 'Replace' : 'Upload'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingField !== null} onChange={(event) => void uploadMappedImage('bannerImages', slot.key, event)} /></label>{url && <button type="button" className="studio-link-button" onClick={() => resetMappedImage('bannerImages', slot.key)}>Use default</button>}</div>; })}</div></section><button className="studio-primary studio-publish" disabled={busyAction}>{busyAction ? 'Publishing…' : 'Publish storefront changes'} <Check size={16} /></button></form>}
        {tab === 'content' && <form className="studio-section studio-content-form" onSubmit={(event) => void saveContent(event)}>
          <section className="studio-panel">
            <div className="studio-panel-heading"><div><h2>Header and footer logo</h2><span>Upload your AHUZAH logo. The existing star and zoom effects remain in place.</span></div><Image size={18} /></div>
            <div className="studio-logo-editor">
              <img src={content.brandLogoUrl || '/ahuzah-logo.svg?v=2'} alt="AHUZAH logo preview" />
              <div className="studio-logo-actions">
                <label className="studio-secondary upload-trigger">{uploadingField === 'brandLogoUrl' ? 'Uploading…' : content.brandLogoUrl ? 'Replace logo' : 'Upload logo'}<input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingField !== null || busyAction} onChange={(event) => void uploadContentImage('brandLogoUrl', event)} /></label>
                {content.brandLogoUrl && <button type="button" className="studio-link-button" disabled={uploadingField !== null || busyAction} onClick={() => setContent((current) => ({ ...current, brandLogoUrl: '' }))}>Use default AHUZAH logo</button>}
                <small>JPG, PNG or WebP. Click Publish storefront text to save.</small>
              </div>
            </div>
          </section>
          <section className="studio-panel">
            <div className="studio-panel-heading"><div><h2>Additional storefront text</h2><span>Edit homepage campaigns, section headings, service information, contact, newsletter, and footer copy</span></div><Megaphone size={18} /></div>
            {storefrontCopyGroups.map((group) => <fieldset className="studio-copy-group" key={group}>
              <legend>{group}</legend>
              <div className="studio-form-grid">
                {storefrontCopyFields.filter((field) => field.group === group).map((field) => <label key={field.id}>{field.label}
                  <textarea rows={field.defaultValue.length > 70 ? 3 : 1} maxLength={500} required value={content.copy?.[field.id] ?? defaultStorefrontCopy[field.id]} onChange={(event) => setContent({ ...content, copy: { ...content.copy, [field.id]: event.target.value } })} />
                </label>)}
              </div>
            </fieldset>)}
          </section>
          <section className="studio-panel">
            <div className="studio-panel-heading"><div><h2>Social media links</h2><span>Optional usernames or HTTPS profile links appear in the storefront footer after publishing</span></div><Megaphone size={18} /></div>
            <div className="studio-form-grid">
              {storefrontSocialPlatforms.map(({ id, label }) => <label key={id}>{label} username or URL<input type="text" inputMode="url" autoCapitalize="none" spellCheck={false} maxLength={500} placeholder="yourusername" value={content.socialLinks?.[id] || ''} onChange={(event) => setContent((current) => ({ ...current, socialLinks: { ...current.socialLinks, [id]: event.target.value } }))} /></label>)}
            </div>
            <p className="studio-muted">Enter a username with or without @, or paste a full HTTPS profile URL.</p>
          </section>
          <button className="studio-primary studio-publish" disabled={busyAction}>{busyAction ? 'Publishing…' : 'Publish storefront text'} <Check size={16} /></button>
        </form>}
        {tab === 'payments' && <section className="studio-section">
          <section className="studio-panel"><h2>Payments</h2><p>Active provider: <strong>{activePaymentProvider.replaceAll('_', ' ')}</strong>. PayU payments are confirmed only after server-side verification with PayU. Gmail alerts are candidates only and never mark an order paid automatically.</p>
            <section className="studio-panel">
              <div className="studio-panel-heading"><div><h3>Payment review assistant</h3><span>{paymentAlerts.length + proofReviewOrders.length} items need evidence review</span></div><PackageCheck size={18} /></div>
              <p className="studio-muted">The assistant ranks bank-alert candidates by exact amount and transaction time. It does not read screenshot text, estimate a probability, or mark payments paid. Verify every credit in your bank or payment provider before confirming.</p>
              {proofReviewOrders.length === 0 ? <p className="studio-muted">No customer-submitted screenshots are waiting for review.</p> : <div className="studio-review-queue">
                <h4>Customer-submitted screenshots · not proof of settlement</h4>
                {proofReviewOrders.map((proof) => <article className="studio-list-row" key={proof.id}>
                  <div><strong>{proof.customerName} · {money(proof.amount / 100)}</strong><small>Order {proof.id} · submitted {new Date(proof.uploadedAt).toLocaleString()} · {proof.status.replaceAll('_', ' ')}</small><small>{proof.note}</small></div>
                  <button className="studio-secondary" type="button" onClick={() => setTab('orders')}>Review screenshot in Orders</button>
                </article>)}
              </div>}
            </section>
            <section className="studio-panel studio-payu-settings">
              <div className="studio-panel-heading"><div><h3>PayU India checkout</h3><span>{payuSettings?.configured ? `Configured · ${payuSettings.mode} mode` : 'Not configured'}</span></div><CreditCard size={18} /></div>
              {payuSettings?.configured && !editingPayU && <div className="studio-form-actions">
                <p className="studio-muted">Merchant key and salt are encrypted at rest and never shown again. The webhook URL must also be registered in your PayU merchant dashboard.</p>
                <p><strong>Callback URL:</strong> {payuSettings.callbackUrl}<br /><strong>Webhook URL:</strong> {payuSettings.webhookUrl}<br /><strong>Payment link:</strong> {payuSettings.paymentLink ? <a href={payuSettings.paymentLink} target="_blank" rel="noopener noreferrer">Open configured link</a> : 'Not configured'}</p>
                <button className="studio-secondary" type="button" disabled={busyAction} onClick={() => setEditingPayU(true)}>Edit PayU settings</button>
                <button className="studio-secondary" type="button" disabled={busyAction} onClick={() => void removePayUConfiguration()}>Delete PayU settings</button>
              </div>}
              {editingPayU && <form className="studio-form-grid" onSubmit={(event) => void savePayUConfiguration(event)}>
                <label>PayU environment<select value={payuForm.mode} onChange={(event) => setPayuForm({ ...payuForm, mode: event.target.value as PayUSettingsForm['mode'], merchantKey: '', merchantSalt: '' })}><option value="test">Test (sandbox)</option><option value="production">Production (live payments)</option></select></label>
                <label>{payuForm.mode === 'test' ? 'Test' : 'Production'} merchant key{payuSettings?.hasMerchantKey && payuSettings.mode === payuForm.mode && <small>Configured. Leave blank to keep the current key.</small>}<input type="password" autoComplete="new-password" required={!payuSettings?.configured || payuSettings.mode !== payuForm.mode} value={payuForm.merchantKey} onChange={(event) => setPayuForm({ ...payuForm, merchantKey: event.target.value })} maxLength={256} placeholder={`Enter PayU ${payuForm.mode} key`} /></label>
                <label>{payuForm.mode === 'test' ? 'Test' : 'Production'} merchant salt{payuSettings?.hasMerchantSalt && payuSettings.mode === payuForm.mode && <small>Configured. Leave blank to keep the current salt.</small>}<input type="password" autoComplete="new-password" required={!payuSettings?.configured || payuSettings.mode !== payuForm.mode} value={payuForm.merchantSalt} onChange={(event) => setPayuForm({ ...payuForm, merchantSalt: event.target.value })} maxLength={256} placeholder={`Enter PayU ${payuForm.mode} salt`} /></label>
                {payuSettings?.configured && payuSettings.mode !== payuForm.mode && <p className="studio-muted">Switching replaces the currently saved credentials; save them securely first. Verification of outstanding {payuSettings.mode} payments may be unavailable until those credentials are restored.</p>}
                <label>Payment callback URL<input type="url" required value={payuForm.callbackUrl} onChange={(event) => setPayuForm({ ...payuForm, callbackUrl: event.target.value })} maxLength={2000} /></label>
                <label>PayU webhook URL<input type="url" required value={payuForm.webhookUrl} onChange={(event) => setPayuForm({ ...payuForm, webhookUrl: event.target.value })} maxLength={2000} /></label>
                <label>PayU payment link (optional)<input type="url" pattern="https://u\.payu\.in/.+" value={payuForm.paymentLink} onChange={(event) => setPayuForm({ ...payuForm, paymentLink: event.target.value })} maxLength={2000} placeholder="https://u.payu.in/..." /><small>Stored for owner reference only. Automatic order-linked checkout remains the customer payment flow.</small></label>
                <small>Get test credentials in your PayU dashboard: switch to Test Mode, then open Developer → API Keys. Use the key and Salt-32 bit. <a href="https://docs.payu.in/docs/generate-test-merchant-key-and-salt" target="_blank" rel="noopener noreferrer">PayU instructions</a>. Never share your key or salt. Configure the webhook URL in PayU as well.</small>
                <div className="studio-form-actions"><button className="studio-primary" type="submit" disabled={busyAction}>{busyAction ? 'Saving…' : payuSettings?.configured ? 'Save PayU changes' : 'Save and enable PayU'} <Check size={15} /></button>
                  {payuSettings?.configured && <button className="studio-secondary" type="button" disabled={busyAction} onClick={() => { setPayuForm({ merchantKey: '', merchantSalt: '', mode: payuSettings.mode, callbackUrl: payuSettings.callbackUrl, webhookUrl: payuSettings.webhookUrl, paymentLink: payuSettings.paymentLink || '' }); setEditingPayU(false); }}>Cancel edit</button>}
                  {payuSettings?.configured && <button className="studio-secondary" type="button" disabled={busyAction} onClick={() => void removePayUConfiguration()}>Delete PayU settings</button>}
                </div>
              </form>}
            </section>
            <div className="studio-panel-heading"><div><h3>Axis Bank Gmail alerts</h3><span>{gmailAlertsConfigured ? 'Read-only Gmail watcher is configured' : 'Configure Gmail OAuth credentials on the server to receive alerts'}</span></div><button className="studio-secondary" type="button" onClick={() => void refreshOrders(key)}>Refresh alerts</button></div>
            {!gmailAlertsConfigured && <p className="studio-muted">Set GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN, and GMAIL_TRUSTED_BANK_SENDERS in the server environment. Use a refresh token authorized for Gmail read-only access and configure only independently verified bank sender addresses.</p>}
            {gmailAlertsConfigured && paymentAlerts.length === 0 && <p className="studio-muted">No unreviewed bank-credit alerts</p>}
            {paymentAlerts.map((alert) => <article className="studio-list-row" key={alert.id}>
              <div><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(alert.amount / 100)} · Bank reference {alert.transactionReference}</strong><small>Review required · {alert.sender || 'Axis Bank email'} · received {new Date(alert.receivedAt).toLocaleString()}</small>
                {alert.transactionAt && <small>Transaction: {new Date(alert.transactionAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} {alert.transactionTimezone} · {alert.transactionType}{alert.accountSuffix ? ` · account ending ${alert.accountSuffix}` : ''}{alert.additionalReference ? ` · additional reference ${alert.additionalReference}` : ''}</small>}
                {alert.duplicateConflict && <small>Conflicting alerts share this bank reference. Review the bank statement before taking action.</small>}
                {alert.candidates.length > 0 ? alert.candidates.map((candidate) => <div key={candidate.id}><small>{candidate.customerName} · order {candidate.id} · {new Date(candidate.createdAt).toLocaleString()} · {candidate.status}</small><small>Review priority: {candidate.matchLevel === 'amount_and_time' ? 'amount and transaction time match' : candidate.matchLevel === 'timing_mismatch' ? 'timing mismatch — investigate before matching' : 'amount-only match'} · {candidate.reasons.join('; ')}</small><button className="studio-primary" type="button" disabled={busyAction} onClick={() => void confirmBankAlert(alert, candidate)}>Verify bank credit and confirm order <Check size={15} /></button></div>) : <small>No open UPI order with this amount predates the alert. Check the bank statement and order history before taking action.</small>}
              </div>
              <button className="studio-secondary" type="button" disabled={busyAction} onClick={() => void dismissBankAlert(alert)}>Dismiss</button>
            </article>)}
          </section>
          <section className="studio-panel"><h3>Payment verification levels</h3>
            <p>EMAIL_CONFIRMED is not enabled: the bank alert does not yet provide a validated independent order association. BANK_VERIFIED is not available without an official bank or provider integration. Manual reconciliation is neither level.</p>
            <h3>Gmail alert history</h3>
            <label>Search alert history<input value={paymentHistorySearch} onChange={(event) => setPaymentHistorySearch(event.target.value)} placeholder="Message ID, bank reference, order or sender" /></label>
            {paymentAlertHistory.filter((alert) => [alert.id, alert.transactionReference, alert.matchedOrderId, alert.sender].some((value) => value?.toLowerCase().includes(paymentHistorySearch.trim().toLowerCase()))).map((alert) => <article className="studio-list-row" key={alert.id}>
              <div><strong>{alert.transactionReference} · {alert.status === 'confirmed' ? 'Manually reconciled' : alert.status.replaceAll('_', ' ')}</strong>
                <small>Gmail message {alert.id} · {alert.sender || 'sender not recorded'}{alert.matchedOrderId ? ` · order ${alert.matchedOrderId}` : ''}</small>
                {alert.duplicateConflict && <small>Conflicting duplicate alert</small>}
                {alert.history?.map((event, index) => <small key={`${event.at}-${index}`}>{new Date(event.at).toLocaleString()} · {event.action.replaceAll('_', ' ')}{event.messageId ? ` · message ${event.messageId}` : ''}{event.orderId ? ` · order ${event.orderId}` : ''}</small>)}
                {!alert.history?.length && <small>Detailed history was not recorded for this older alert.</small>}
              </div>
            </article>)}
          </section>
        </section>}
        {tab === 'orders' && <section className="studio-section studio-orders">
          <button className="studio-button" type="button" onClick={() => void refreshOrders(key)}>Refresh orders</button>
          {orders.length === 0 && <section className="studio-panel"><p className="studio-muted">There are no orders yet</p></section>}
          {orders.map((order) => <article className="studio-panel studio-order" key={order.id}>
            <div className="studio-order-heading"><div><span className="studio-eyebrow">{order.id}</span><h2>{order.shippingAddress.name}</h2><p>{new Date(order.createdAt).toLocaleString()} · {money(order.amount / 100)}</p><p>{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'UPI'} · payment {order.paymentStatus || 'pending'}{order.paymentReference ? ` · reference ${order.paymentReference}` : ''}</p>{order.manualPaymentReference && <p>Bank transaction reference: {order.manualPaymentReference}</p>}{order.payerUpiId && <p>Customer UPI ID (to match the bank credit): {order.payerUpiId}</p>}</div><span className={`order-status status-${order.status}`}>{order.status.replaceAll('_', ' ')}</span></div>
            <div className="studio-order-details"><div><h3>Delivery</h3><p>{order.shippingAddress.addressLine1}{order.shippingAddress.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ''}<br />{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}<br />{order.shippingAddress.phone}</p><label>Tracking number<input value={order.trackingNumber || ''} onChange={(event) => setOrders((current) => current.map((entry) => entry.id === order.id ? { ...entry, trackingNumber: event.target.value } : entry))} placeholder="Carrier tracking reference" maxLength={100} /></label><label>Carrier tracking link<input type="url" value={order.trackingUrl || ''} onChange={(event) => setOrders((current) => current.map((entry) => entry.id === order.id ? { ...entry, trackingUrl: event.target.value } : entry))} placeholder="https://carrier.example/track/…" maxLength={2000} onBlur={(event) => { if (event.target.value && !event.target.value.startsWith('https://')) fail(new Error('Tracking link must start with https://')); }} /></label></div><div><h3>Items</h3>{order.items.map((item, index) => <p key={`${item.sku}-${index}`}>{item.quantity} × {item.name}{item.size ? ` · Size ${item.size}` : ''} <small>({item.sku})</small></p>)}{order.review && <div className="owner-order-review"><strong>Customer rating: {'★'.repeat(order.review.rating)}{'☆'.repeat(5 - order.review.rating)}</strong>{order.review.comment && <p>{order.review.comment}</p>}<small>{new Date(order.review.createdAt).toLocaleString()}</small></div>}</div></div>
            {order.manualPaymentProof && <section className="owner-payment-proof"><div><strong>Customer payment screenshot submitted</strong><small>{new Date(order.manualPaymentProof.uploadedAt).toLocaleString()} · Review against the bank statement; the image is not proof of settlement.</small></div><button className="studio-secondary" type="button" disabled={busyAction} onClick={() => void togglePaymentProof(order)}>{order.paymentProofPreviewUrl ? 'Hide screenshot' : 'View screenshot'}</button>{order.paymentProofPreviewUrl && <img src={order.paymentProofPreviewUrl} alt={`Payment screenshot submitted for order ${order.id}`} />}</section>}
                        {order.returnRequest && <div className="studio-return"><div><strong>{order.returnRequest.action} requested · {order.returnRequest.status}</strong><p>{order.returnRequest.reason}</p></div>{order.returnRequest.status === 'requested' && <div className="studio-return-actions"><button onClick={() => void resolveReturn(order, 'approved')} disabled={busyAction}>Approve</button><button onClick={() => void resolveReturn(order, 'rejected')} disabled={busyAction}>Decline</button></div>}</div>}
            <div className="studio-order-actions"><button className="studio-secondary" onClick={() => void deleteOrder(order)} disabled={busyAction}>Delete order</button>{(order.status === 'paid' || (order.paymentMethod === 'cod' && order.status === 'confirmed')) && <button className="studio-primary" onClick={() => void updateOrder(order, 'shipped')} disabled={busyAction}>Mark shipped <PackageCheck size={15} /></button>}{order.status === 'shipped' && <button className="studio-primary" onClick={() => void updateOrder(order, 'out_for_delivery')} disabled={busyAction}>Mark out for delivery <PackageCheck size={15} /></button>}{order.status === 'out_for_delivery' && <button className="studio-primary" onClick={() => void updateOrder(order, 'delivered')} disabled={busyAction}>Mark delivered <Check size={15} /></button>}{order.paymentMethod === 'upi' && !order.payuTxnId && order.paymentStatus !== 'paid' && ['pending_payment', 'cancelled'].includes(order.status) && <button className="studio-primary" onClick={() => void confirmUpiPaid(order)} disabled={busyAction}>Confirm legacy UPI payment received <Check size={15} /></button>}{order.paymentMethod === 'cod' && order.status === 'delivered' && order.paymentStatus === 'pending' && <button className="studio-secondary" onClick={() => void markCodPaid(order)} disabled={busyAction}>Mark cash collected / paid <Check size={15} /></button>}<small>Status updates email the customer Mark out for delivery when the carrier reports it; carrier status is not automatically connected</small><small>Returns and replacements are accepted within 7 days after delivery</small></div>
          </article>)}
        </section>}
        {tab === 'support' && <section className="studio-section studio-orders">{supportTickets.length === 0 ? <section className="studio-panel"><p className="studio-muted">No customer support tickets yet</p></section> : supportTickets.map((ticket) => <article className="studio-panel" key={ticket.id}><div className="studio-panel-heading"><div><span className="studio-eyebrow">{ticket.id}</span><h2>{ticket.category === 'delivery' ? 'Delivery issue' : ticket.category === 'complaint' ? 'Customer complaint' : 'Customer request'}</h2><span>{ticket.email} · {new Date(ticket.createdAt).toLocaleString()}</span></div><span className={`order-status status-${ticket.status}`}>{ticket.status}</span></div><p className="studio-ticket-message">{ticket.message}</p>{ticket.status === 'open' && <button className="studio-secondary" onClick={() => void resolveSupportTicket(ticket)} disabled={busyAction}>Mark resolved <Check size={15} /></button>}</article>)}</section>}
        {tab === 'marketing' && <><MarketingDashboard integrations={integrations} eventCounts={analytics?.eventCounts || {}} /><MarketingAutomations ownerKey={key} /></>}
        {tab === 'social' && <SocialScheduler ownerKey={key} />}
        {tab === 'ads' && <AdStudio ownerKey={key} products={products} aiReady={Boolean(integrations?.ai)} />}
        {tab === 'assistant' && <section className="studio-panel studio-assistant"><div className="studio-panel-heading"><div><h2>AHUZAH AI agent</h2><span>Live store context with approval before changes</span></div><Sparkles size={18} /></div>{!integrations?.ai && <p className="studio-agent-setup">Set OPENAI_API_KEY to enable natural-language planning Exact stock commands still produce approval proposals</p>}<div className="assistant-thread">{chat.length === 0 && <div className="assistant-welcome"><Sparkles size={19} /><p>What should I look into or prepare?</p><small>Inventory, order updates, and customer email drafts</small></div>}{chat.map((entry, index) => <div className={`assistant-message ${entry.role}`} key={`${entry.role}-${index}`}><span>{entry.role === 'owner' ? 'You' : 'AHUZAH agent'}</span><p>{entry.text}</p></div>)}{pendingAgentAction && <div className="assistant-action"><div><strong>{pendingAgentAction.type === 'update_stock' ? 'Inventory change' : pendingAgentAction.type === 'update_order_status' ? 'Order status change' : 'Customer email draft'}</strong><p>{pendingAgentAction.type === 'update_stock' ? `${pendingAgentAction.productName} (${pendingAgentAction.sku}): ${pendingAgentAction.previousStock} → ${pendingAgentAction.stock} units` : pendingAgentAction.type === 'update_order_status' ? `${pendingAgentAction.orderId}: ${pendingAgentAction.previousStatus} → ${pendingAgentAction.status}` : `${pendingAgentAction.kind.replaceAll('_', ' ')} for order ${pendingAgentAction.orderId}`}</p>{pendingAgentAction.type === 'draft_email' && <small>The agent will prepare a draft It will not send without your separate review</small>}</div><div><button type="button" className="studio-secondary" onClick={() => setPendingAgentAction(null)} disabled={busyAction}>Dismiss</button><button type="button" className="studio-primary" onClick={() => void approveAgentAction()} disabled={busyAction}>{pendingAgentAction.type === 'draft_email' ? 'Prepare draft' : 'Approve action'} <Check size={15} /></button></div></div>}{busyAction && <div className="assistant-typing"><LoaderCircle className="spin" size={15} /> Working…</div>}</div><form className="assistant-compose" onSubmit={(event) => void askAssistant(event)}><input name="message" maxLength={4000} placeholder="Ask the agent about your store…" aria-label="Message the AHUZAH AI agent" required disabled={busyAction || Boolean(pendingAgentAction)} /><button aria-label="Send message" disabled={busyAction || Boolean(pendingAgentAction)}><Send size={17} /></button></form></section>}
        {tab === 'social' && <section className="studio-section studio-social"><section className="studio-panel"><div className="studio-panel-heading"><div><h2>Social post generator</h2><span>AI writes a product-aware caption using live catalog details</span></div><Sparkles size={18} /></div>{!integrations?.ai && <p className="studio-agent-setup" role="status">AI caption generation is unavailable until OPENAI_API_KEY is set in the server environment Configure the key and refresh Owner Studio to enable this tool</p>}<label>Choose a live product<select value={socialProductId} onChange={(event) => setSocialProductId(event.target.value)}>{products.filter((product) => product.active).map((product) => <option key={product.id} value={product.id}>{product.name} · {product.stock} in stock</option>)}</select></label><button className="studio-primary" onClick={() => void generateCaption()} disabled={busyAction || !socialProductId || !integrations?.ai}>{busyAction ? 'Writing…' : 'Generate caption'} <Sparkles size={15} /></button>{caption && <label className="caption-output">Generated copy<textarea value={caption} onChange={(event) => setCaption(event.target.value)} rows={7} /><small>Review product claims and pricing before publishing</small></label>}</section></section>}
      </main>
    </div>}
  </div>;
}
