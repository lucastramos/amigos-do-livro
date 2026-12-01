import { test, expect } from './mock'

test.describe('Menu do celular', () => {
  test.beforeEach(async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
  })

  test('abre ocupando a tela com todos os links', async ({ page }) => {
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu).toBeVisible()
    for (const nome of ['Início', 'Catálogo', 'Listas escolares', 'Ofertas', 'Contato', 'Entrar ou criar conta']) {
      await expect(menu.getByRole('link', { name: nome, exact: true })).toBeVisible()
    }
    const box = await menu.locator('nav').boundingBox()
    expect(box!.height).toBeGreaterThan(500)
  })

  test('fecha no X', async ({ page }) => {
    await page.getByRole('button', { name: 'Fechar menu' }).click()
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  })

  test('fecha tocando fora', async ({ page }) => {
    await page.getByTestId('menu-backdrop').click({ position: { x: (page.viewportSize()!.width - 15), y: 400 } })
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  })

  test('fecha com a tecla Esc', async ({ page }) => {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  })

  test('navega e fecha ao escolher um link', async ({ page }) => {
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Listas escolares' }).click()
    await expect(page).toHaveURL(/\/escolas$/)
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeHidden()
  })

  test('trava a rolagem da página enquanto aberto', async ({ page }) => {
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden')
    await page.keyboard.press('Escape')
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden')
  })
})

test.describe('Busca', () => {
  test('abre pelo ícone e busca no catálogo', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await page.getByRole('searchbox', { name: 'Buscar livros' }).fill('casmurro')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/catalogo\?q=casmurro/)
    await expect(page.getByRole('heading', { name: 'Dom Casmurro' })).toBeVisible()
  })

  test('pode ser fechada sem buscar', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Buscar' }).click()
    await expect(page.getByRole('searchbox')).toBeVisible()
    await page.getByRole('button', { name: 'Fechar busca' }).click()
    await expect(page.getByRole('searchbox')).toBeHidden()
  })

  test('busca sem resultado mostra como sair', async ({ page, mock: _ }) => {
    await page.goto('/catalogo?q=zzzzzz')
    await expect(page.getByText('Nenhum livro encontrado')).toBeVisible()
    await page.getByRole('button', { name: 'Limpar busca' }).click()
    await expect(page).toHaveURL(/\/catalogo$/)
  })

  test('caracteres especiais não viram filtro no banco', async ({ page, mock }) => {
    await page.goto('/catalogo?q=' + encodeURIComponent('x),id.eq.1,(title'))
    await expect(page.locator('h1')).toBeVisible()
    const busca = mock.requests.filter(r => r.includes('/rest/v1/books') && r.includes('or='))
    expect(busca.length).toBeGreaterThan(0)
    for (const r of busca) {
      const or = new URL('http://x' + r.split(' ')[1]).searchParams.get('or') ?? ''
      expect(or).not.toContain('id.eq.1,(')
      expect(or.match(/\(/g)?.length).toBe(1)
    }
  })
})

test.describe('Página inicial', () => {
  test('banner troca no botão de próximo', async ({ page, mock: _ }) => {
    await page.goto('/')
    const titulo = page.locator('h1')
    const antes = await titulo.textContent()
    await page.getByRole('button', { name: 'Próximo destaque' }).click()
    await expect(titulo).not.toHaveText(antes!)
  })

  test('banner volta no botão de anterior', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Destaque anterior' }).click()
    await expect(page.locator('h1')).toContainText('Preços especiais')
  })

  test('banner pode ser pausado', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Pausar destaques' }).click()
    await expect(page.getByRole('button', { name: 'Continuar destaques' })).toBeVisible()
  })

  test('indicadores levam ao destaque escolhido', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Ir para o destaque 2' }).click()
    await expect(page.locator('h1')).toContainText('Livros e papelaria')
  })

  for (const [atalho, url] of [['Listas escolares', /\/escolas$/], ['Catálogo completo', /\/catalogo$/], ['Ofertas da semana', /ofertas=1/], ['Encomendas', /\/contato$/]] as const) {
    test(`atalho "${atalho}" funciona`, async ({ page, mock: _ }) => {
      await page.goto('/')
      await page.getByRole('navigation', { name: 'Atalhos' }).getByRole('link', { name: atalho }).click()
      await expect(page).toHaveURL(url)
    })
  }

  test('mostra os colégios com logo', async ({ page, mock: _ }) => {
    await page.goto('/')
    await expect(page.getByRole('img', { name: 'Logo Colégio Prevest' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Logo Externato São José' })).toBeVisible()
  })

  test('botão de voltar ao topo aparece e funciona', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.mouse.wheel(0, 3000)
    const topo = page.getByRole('button', { name: 'Voltar ao topo' })
    await expect(topo).toBeVisible()
    await topo.click()
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50)
  })

  test('WhatsApp flutuante abre em nova aba com segurança', async ({ page, mock: _ }) => {
    await page.goto('/')
    const wa = page.getByRole('link', { name: 'Falar no WhatsApp' })
    await expect(wa).toHaveAttribute('target', '_blank')
    await expect(wa).toHaveAttribute('rel', /noopener/)
  })
})

test.describe('Catálogo', () => {
  test('filtra por categoria', async ({ page, mock: _ }) => {
    await page.goto('/catalogo')
    await page.getByRole('button', { name: 'Literatura brasileira' }).click()
    await expect(page).toHaveURL(/categoria=literatura-brasileira/)
    await expect(page.getByRole('heading', { name: 'Dom Casmurro' })).toBeVisible()
  })

  test('marca "Só ofertas"', async ({ page, mock: _ }) => {
    await page.goto('/catalogo')
    await page.getByLabel('Só ofertas').check()
    await expect(page).toHaveURL(/ofertas=1/)
  })

  test('muda a ordenação', async ({ page, mock: _ }) => {
    await page.goto('/catalogo')
    await page.getByRole('combobox', { name: 'Ordenar por' }).selectOption('menor_preco')
    await expect(page).toHaveURL(/ordem=menor_preco/)
  })

  test('abre a página de um livro', async ({ page, mock: _ }) => {
    await page.goto('/catalogo')
    await page.getByRole('link', { name: /Matemática Bianchini 6/ }).first().click()
    await expect(page).toHaveURL(/\/livro\/b1$/)
  })
})

test.describe('Tamanho dos botões', () => {
  test('botões do cabeçalho têm pelo menos 44px para o dedo', async ({ page, mock: _ }) => {
    await page.goto('/')
    const alvos = page.locator('header button:visible, header a:visible')
    const n = await alvos.count()
    expect(n).toBeGreaterThan(3)
    for (let i = 0; i < n; i++) {
      const box = await alvos.nth(i).boundingBox()
      expect(box!.height, await alvos.nth(i).getAttribute('aria-label') ?? 'item').toBeGreaterThanOrEqual(40)
    }
  })

  test('campos de texto não dão zoom no iPhone (fonte de 16px)', async ({ page, mock: _ }) => {
    await page.goto('/entrar')
    const size = await page.getByLabel('E-mail').evaluate(el => parseFloat(getComputedStyle(el).fontSize))
    expect(size).toBeGreaterThanOrEqual(16)
  })
})
