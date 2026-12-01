import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'
import { test, expect } from '@playwright/test'

// Verificações de segurança que não dependem do navegador: configuração de produção,
// regras do banco e o que vai junto no site publicado.
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (f: string) => readFileSync(join(root, f), 'utf8')
const vercel = JSON.parse(read('vercel.json')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }
const header = (key: string) => vercel.headers.find(h => h.source === '/(.*)')?.headers.find(h => h.key === key)?.value ?? ''
const schema = read('supabase/schema.sql')

test.describe('Segurança', () => {
  test('política de conteúdo (CSP) bloqueia scripts de fora', () => {
    const csp = header('Content-Security-Policy')
    expect(csp).toContain("script-src 'self'")
    expect(csp).not.toContain("'unsafe-eval'")
    expect(csp).toContain("object-src 'none'")
  })

  test('o site não pode ser embutido em outro (clickjacking)', () => {
    expect(header('Content-Security-Policy')).toContain("frame-ancestors 'none'")
    expect(header('X-Frame-Options')).toBe('DENY')
  })

  test('força HTTPS e bloqueia adivinhação de tipo de arquivo', () => {
    expect(header('Strict-Transport-Security')).toMatch(/max-age=\d{8,}/)
    expect(header('X-Content-Type-Options')).toBe('nosniff')
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
  })

  test('todas as tabelas do banco têm RLS ligada', () => {
    const tables = [...schema.matchAll(/create table if not exists public\.(\w+)/g)].map(m => m[1])
    expect(tables.length).toBeGreaterThanOrEqual(7)
    for (const t of tables) expect(schema, `RLS em ${t}`).toMatch(new RegExp(`alter table public\\.${t}\\s+enable row level security`))
  })

  test('o pedido é validado e limitado no banco', () => {
    expect(schema).toContain("p_payment_method not in ('pix', 'cartao_retirada', 'dinheiro')")
    expect(schema).toContain('v_qty > 50')
    expect(schema).toContain("interval '10 minutes'")
    expect(schema).toMatch(/coalesce\(v_book\.promo_price, v_book\.price\)/) // preço vem do banco, não do navegador
  })

  test('cliente não consegue se promover a admin', () => {
    expect(schema).toContain('create trigger profiles_protect_admin')
  })

  test('upload só aceita imagens comuns de até 3 MB (sem SVG)', () => {
    expect(schema).toMatch(/allowed_mime_types = array\['image\/jpeg', 'image\/png', 'image\/webp', 'image\/avif'\]/)
    expect(schema).toContain('file_size_limit = 3145728')
  })

  test('nenhuma chave secreta vai junto no site publicado', () => {
    const dir = join(root, 'dist', 'assets')
    test.skip(!existsSync(dir), 'build ainda não gerado')
    for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) {
      const js = readFileSync(join(dir, f), 'utf8')
      expect(js, f).not.toMatch(/sb_secret_[A-Za-z0-9]/) // chave secreta no formato novo
      // chaves no formato JWT: a pública (anon) pode ir; a de administrador (service_role) nunca
      for (const jwt of js.match(/eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]+/g) ?? []) {
        const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8'))
        expect(payload.role, `${f}: chave de administrador exposta`).not.toBe('service_role')
      }
    }
  })

  test('arquivo .env com chaves não está no repositório', () => {
    const tracked = execSync('git ls-files', { cwd: root, encoding: 'utf8' }).split('\n')
    expect(tracked.filter(f => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith('.example'))).toEqual([])
  })

  test('links externos abertos em nova aba não dão acesso à página', () => {
    const src = execSync('git grep -n "target=\\"_blank\\"" -- src', { cwd: root, encoding: 'utf8' }).trim().split('\n')
    for (const line of src) expect(line, line).toMatch(/rel="noopener noreferrer"|rel="noreferrer"/)
  })
})
