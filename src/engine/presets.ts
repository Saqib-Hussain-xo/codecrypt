import { analyzeCodebase } from './analyzer';
import type { CryptReport, VirtualFile } from './types';

export interface PresetRepo {
  id: string;
  label: string;
  tagline: string;
  files: VirtualFile[];
}

const ECOMMERCE_MONOLITH_FILES: VirtualFile[] = [
  {
    path: 'package.json',
    content: JSON.stringify(
      {
        name: 'legacy-shop-monolith',
        version: '0.9.4',
        dependencies: {
          react: '^18.2.0',
          moment: '^2.29.4',
          request: '^2.88.2',
          colors: '*',
          lodash: '^4.17.21',
        },
        devDependencies: {
          tslint: '^6.1.3',
          'node-sass': '^7.0.1',
        },
      },
      null,
      2,
    ),
  },
  {
    path: 'src/checkout/CartEngine.ts',
    lastModifiedDaysAgo: 420,
    content: [
      "import { formatCurrency } from '../utils/money';",
      "import { logAudit } from '../utils/logger';",
      '',
      '// FIXME: Race condition when two coupons apply simultaneously',
      '// HACK: Mutating global cart state until v2 rewrite',
      'export function calculateCheckout(cart: any, user: any): any {',
      '  console.log("DEBUG cart payload:", cart);',
      '  let total = 0;',
      '  // TODO: Support multi-currency tax rules',
      '  for (const item of cart.items as any[]) {',
      '    total += item.price * item.qty;',
      '  }',
      '  if (user?.vip) {',
      '    // @ts-ignore legacy discount field',
      '    total = total * (1 - (user.legacyDiscount ?? 0.1));',
      '  }',
      '  logAudit("checkout", total);',
      '  return { total: formatCurrency(total), raw: total };',
      '}',
      ...Array.from({ length: 245 }, (_, i) => `// legacy branch rule ${i + 1}`),
    ].join('\n'),
  },
  {
    path: 'src/utils/money.ts',
    content: [
      'export function formatCurrency(amount: number): string {',
      '  return `$${amount.toFixed(2)}`;',
      '}',
    ].join('\n'),
  },
  {
    path: 'src/utils/money.test.ts',
    content: [
      "import { formatCurrency } from './money';",
      'if (formatCurrency(10) !== "$10.00") throw new Error("fail");',
    ].join('\n'),
  },
  {
    path: 'src/utils/logger.ts',
    content: [
      '// TODO: Replace console sink with OpenTelemetry',
      'export function logAudit(event: string, payload: unknown): void {',
      '  console.log("[AUDIT]", event, payload);',
      '}',
    ].join('\n'),
  },
  {
    path: 'src/api/legacyWebhook.ts',
    lastModifiedDaysAgo: 510,
    content: [
      "import { calculateCheckout } from '../checkout/CartEngine';",
      '// XXX: Signature verification disabled for staging!',
      '// eslint-disable-next-line @typescript-eslint/no-explicit-any',
      'export async function handleWebhook(req: any, res: any) {',
      '  console.warn("Received unverified webhook");',
      '  const result = calculateCheckout(req.body.cart, req.body.user);',
      '  res.json(result);',
      '}',
    ].join('\n'),
  },
];

const MICROSERVICE_CHIMERA_FILES: VirtualFile[] = [
  {
    path: 'package.json',
    content: JSON.stringify(
      {
        name: 'spectral-gateway',
        version: '2.1.0',
        dependencies: {
          express: '^4.19.2',
          zod: '^3.23.8',
          uuidv4: '^6.2.13',
        },
      },
      null,
      2,
    ),
  },
  {
    path: 'src/server.ts',
    content: [
      "import { routeRequest } from './router';",
      "import { verifyToken } from './auth';",
      '// TODO: Add graceful shutdown on SIGTERM',
      'export function startServer(port: number) {',
      '  console.log("Booting gateway on", port);',
      '  return { routeRequest, verifyToken };',
      '}',
    ].join('\n'),
  },
  {
    path: 'src/auth.ts',
    content: [
      '// FIXME: Rotate hardcoded fallback secret before prod',
      'export function verifyToken(token: string): boolean {',
      '  return token.length > 8;',
      '}',
    ].join('\n'),
  },
  {
    path: 'src/router.ts',
    content: [
      "import { verifyToken } from './auth';",
      'export function routeRequest(path: string, token: string): string {',
      '  if (!verifyToken(token)) return "401";',
      '  return `200:${path}`;',
      '}',
    ].join('\n'),
  },
  {
    path: 'src/router.test.ts',
    content: [
      "import { routeRequest } from './router';",
      'console.log(routeRequest("/health", "123456789"));',
    ].join('\n'),
  },
];

export const PRESET_REPOS: PresetRepo[] = [
  {
    id: 'ecommerce-monolith',
    label: 'Legacy E-Commerce Monolith',
    tagline: 'Deprecated packages, CartEngine bloat, & disabled webhook checks',
    files: ECOMMERCE_MONOLITH_FILES,
  },
  {
    id: 'spectral-gateway',
    label: 'Spectral API Gateway',
    tagline: 'A moderately haunted microservice with auth TODOs & one stale package',
    files: MICROSERVICE_CHIMERA_FILES,
  },
];

export function loadPresetCrypt(presetId: string): CryptReport {
  const preset = PRESET_REPOS.find((p) => p.id === presetId) ?? PRESET_REPOS[0];
  return analyzeCodebase(preset.label, 'Built-in Haunted Preset', preset.files);
}
