import { test, expect, signIn, cartCount, expectNoHorizontalScroll } from './mock'

test.describe('Lista do colégio', () => {
  test.beforeEach(async ({ page, mock: _ }) => { await page.goto('/escolas/colegio-prevest') })

  test('abre na primeira série com livros e mostra o total', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /6º ano/ })).toHaveAttribute('aria-selected', 'true')
    // 189,90 + 159,90 + 2×35,00 (o esgotado fica de fora)
    await expect(page.getByText('R$ 419,80')).toBeVisible()
  })

  test('trocar de série muda a lista e o endereço', async ({ page }) => {
    await page.getByRole('tab', { name: /7º ano/ }).click()
    await expect(page).toHaveURL(/serie=7/)
    await expect(page.getByRole('link', { name: 'O Pequeno Príncipe' })).toBeVisible()
  })

  test('série sem livros publicados tem saída', async ({ page }) => {
    await page.getByRole('tab', { name: /Preparatório ENEM/ }).click()
    await expect(page.getByText('A lista desta série ainda não foi publicada')).toBeVisible()
    await expect(page.getByRole('link', { name: /Fale com a gente/ })).toBeVisible()
  })

  test('desmarcar um livro reduz o total', async ({ page }) => {
    await page.getByRole('checkbox', { name: 'Incluir Caderno de Redação' }).uncheck()
    await expect(page.getByText('R$ 349,80')).toBeVisible()
    await expect(page.getByText('2 de 4 livros selecionados')).toBeVisible()
  })

  test('livro esgotado não pode ser marcado', async ({ page }) => {
    await expect(page.getByRole('checkbox', { name: 'Incluir Inglês Time Zones 1' })).toBeDisabled()
    await expect(page.getByText('Esgotado no momento')).toBeVisible()
  })

  test('coloca a lista inteira no carrinho e oferece ir para ele', async ({ page }) => {
    await page.getByRole('button', { name: 'Adicionar lista ao carrinho' }).click()
    await expect(page.getByText('3 livros adicionados')).toBeVisible()
    expect(await cartCount(page)).toBe(4)
    await page.getByRole('link', { name: 'Ir para o carrinho' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
  })

  test('volta para todos os colégios', async ({ page }) => {
    await page.getByRole('link', { name: 'Todos os colégios' }).click()
    await expect(page).toHaveURL(/\/escolas$/)
  })

  test('colégio sem séries mostra como pedir a lista', async ({ page }) => {
    await page.goto('/escolas/externato-sao-jose')
    await expect(page.getByText('A lista deste colégio ainda não foi publicada')).toBeVisible()
    await expect(page.getByRole('link', { name: /Fale com a gente/ })).toBeVisible()
  })
})

test.describe('Página do livro', () => {
  test('adiciona ao carrinho com a quantidade escolhida', async ({ page, mock: _ }) => {
    await page.goto('/livro/b1')
    await page.getByRole('button', { name: 'Aumentar' }).click()
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
    await expect(page.getByText('Adicionado ao carrinho')).toBeVisible()
    expect(await cartCount(page)).toBe(2)
  })

  test('não deixa passar do estoque', async ({ page, mock: _ }) => {
    await page.goto('/livro/b6')
    await expect(page.getByRole('button', { name: 'Aumentar' })).toBeDisabled()
  })

  test('esgotado oferece encomenda pelo WhatsApp', async ({ page, mock: _ }) => {
    await page.goto('/livro/b4')
    await expect(page.getByRole('link', { name: /Encomendar pelo WhatsApp/ })).toHaveAttribute('href', /wa\.me/)
  })

  test('"Voltar" vindo de link direto leva ao catálogo (não sai do site)', async ({ page, mock: _ }) => {
    await page.goto('/livro/b1')
    await page.getByRole('button', { name: 'Voltar', exact: true }).click()
    await expect(page).toHaveURL(/\/catalogo$/)
  })

  test('"Voltar" depois de navegar volta para a página anterior', async ({ page, mock: _ }) => {
    await page.goto('/escolas/colegio-prevest')
    await page.getByRole('link', { name: 'Matemática Bianchini 6' }).click()
    await page.getByRole('button', { name: 'Voltar', exact: true }).click()
    await expect(page).toHaveURL(/\/escolas\/colegio-prevest/)
  })
})

test.describe('Carrinho', () => {
  test.beforeEach(async ({ page, mock: _ }) => {
    await page.goto('/livro/b1')
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
    await page.goto('/carrinho')
  })

  test('aumenta e diminui a quantidade', async ({ page }) => {
    await page.getByRole('button', { name: 'Aumentar' }).click()
    expect(await cartCount(page)).toBe(2)
    await page.getByRole('button', { name: 'Diminuir' }).click()
    expect(await cartCount(page)).toBe(1)
  })

  test('remover o último item mostra como continuar', async ({ page }) => {
    await page.getByRole('button', { name: /Remover/ }).click()
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
    await page.getByRole('link', { name: 'Explorar catálogo' }).click()
    await expect(page).toHaveURL(/\/catalogo$/)
  })

  test('"Continuar comprando" volta ao catálogo', async ({ page }) => {
    await page.getByRole('link', { name: 'Continuar comprando' }).click()
    await expect(page).toHaveURL(/\/catalogo$/)
  })

  test('finalizar sem login leva para entrar', async ({ page }) => {
    await page.getByRole('link', { name: 'Finalizar pedido' }).click()
    await expect(page).toHaveURL(/\/entrar$/)
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  })

  test('o carrinho continua salvo depois de recarregar', async ({ page }) => {
    await page.reload()
    expect(await cartCount(page)).toBe(1)
    await expectNoHorizontalScroll(page)
  })
})

test.describe('Entrar', () => {
  test.beforeEach(async ({ page, mock: _ }) => { await page.goto('/entrar') })

  test('troca para criar conta e pede nome e WhatsApp', async ({ page }) => {
    await page.getByRole('button', { name: 'Criar conta' }).click()
    await expect(page.getByLabel('Nome completo')).toBeVisible()
    await expect(page.getByLabel('WhatsApp', { exact: true })).toBeVisible()
  })

  test('recuperar senha tem volta', async ({ page }) => {
    await page.getByRole('button', { name: 'Esqueci a senha' }).click()
    await expect(page.getByRole('heading', { name: 'Recuperar senha' })).toBeVisible()
    await page.getByRole('button', { name: 'Já tenho conta' }).click()
    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
  })

  test('exige senha de pelo menos 8 caracteres', async ({ page }) => {
    await expect(page.getByLabel('Senha')).toHaveAttribute('minlength', '8')
  })
})

test.describe('Cliente logado', () => {
  test.beforeEach(async ({ page }) => { await signIn(page) })

  test('vê os pedidos e abre um', async ({ page, mock: _ }) => {
    await page.goto('/pedidos')
    await page.getByRole('link', { name: /#101/ }).click()
    await expect(page.getByRole('heading', { name: 'Pedido #101' })).toBeVisible()
    await page.getByRole('link', { name: '← Todos os pedidos' }).click()
    await expect(page).toHaveURL(/\/pedidos$/)
  })

  test('pedido inexistente tem caminho de volta', async ({ page, mock: _ }) => {
    await page.goto('/pedidos/nao-existe')
    await expect(page.getByText('Pedido não encontrado')).toBeVisible()
    await page.getByRole('link', { name: 'Ver meus pedidos' }).click()
    await expect(page).toHaveURL(/\/pedidos$/)
  })

  test('sem pedidos mostra como começar', async ({ page, mock }) => {
    mock.orders = []
    await page.goto('/pedidos')
    await expect(page.getByText('Você ainda não fez pedidos')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Explorar catálogo' })).toBeVisible()
  })

  test('minha conta leva aos pedidos', async ({ page, mock: _ }) => {
    await page.goto('/conta')
    await expect(page.getByLabel('Nome')).toHaveValue('Cliente Teste')
    await page.getByRole('link', { name: 'Meus pedidos' }).first().click()
    await expect(page).toHaveURL(/\/pedidos$/)
  })

  test('finaliza um pedido com retirada na loja', async ({ page, mock: _ }) => {
    await page.goto('/livro/b1')
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
    await page.goto('/checkout')
    await page.getByLabel('Retirar na loja').check()
    await page.getByRole('button', { name: 'Confirmar pedido' }).click()
    await expect(page).toHaveURL(/\/pedidos\/o-novo\?novo=1/)
    await expect(page.getByText('Pedido recebido!')).toBeVisible()
    expect(await cartCount(page)).toBe(0)
  })

  test('entrega busca o endereço pelo CEP', async ({ page, mock: _ }) => {
    await page.goto('/livro/b1')
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
    await page.goto('/checkout')
    await page.getByLabel('CEP').fill('74000000')
    await page.getByLabel('CEP').blur()
    await expect(page.getByLabel('Rua')).toHaveValue('Rua das Flores')
    await expectNoHorizontalScroll(page)
  })

  test('checkout tem volta para o carrinho', async ({ page, mock: _ }) => {
    await page.goto('/livro/b1')
    await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
    await page.goto('/checkout')
    await page.getByRole('link', { name: 'Voltar ao carrinho' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
  })

  test('checkout com carrinho vazio mostra como continuar', async ({ page, mock: _ }) => {
    await page.goto('/checkout')
    await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Explorar catálogo' })).toBeVisible()
  })

  test('menu do celular mostra a conta e permite sair', async ({ page, mock: _ }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const menu = page.getByRole('dialog', { name: 'Menu' })
    await expect(menu.getByRole('link', { name: 'Meus pedidos' })).toBeVisible()
    await menu.getByRole('button', { name: 'Sair' }).click()
    await expect(page.getByRole('link', { name: 'Entrar', exact: true })).toBeVisible()
  })

  test('cliente comum não entra no painel e tem como voltar', async ({ page, mock: _ }) => {
    await page.goto('/admin')
    await expect(page.getByText('Acesso restrito')).toBeVisible()
    await page.getByRole('link', { name: 'Voltar à loja' }).click()
    await expect(page).toHaveURL(/\/$/)
  })
})

test.describe('Painel da loja (admin)', () => {
  test.beforeEach(async ({ page, mock }) => { mock.isAdmin = true; await signIn(page) })

  test('abas do painel cabem no celular', async ({ page }) => {
    await page.goto('/admin/escolas')
    await expect(page.getByRole('link', { name: 'Colégios' })).toBeVisible()
    await expectNoHorizontalScroll(page)
  })

  test('lista os colégios com a contagem de livros', async ({ page }) => {
    await page.goto('/admin/escolas')
    await expect(page.getByText('4 livros na lista').or(page.getByText('5 livros na lista'))).toBeVisible()
  })

  test('abre o cadastro de um colégio', async ({ page }) => {
    await page.goto('/admin/escolas/s1')
    await expect(page.getByRole('heading', { name: 'Lista de livros' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Voltar' })).toBeVisible()
    await expectNoHorizontalScroll(page)
  })
})

test.describe('Desempenho', () => {
  test('a página inicial abre rápido', async ({ page, mock: _ }) => {
    const t0 = Date.now()
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('h1')).toBeVisible()
    expect(Date.now() - t0).toBeLessThan(3000)
  })

  test('a primeira visita não baixa o código das outras páginas nem fontes externas', async ({ page, mock: _ }) => {
    const pedidos: string[] = []
    page.on('request', r => pedidos.push(r.url()))
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const naAbertura = [...pedidos] // só o que o navegador pediu para abrir a página (antes do pré-carregamento em segundo plano)
    await expect(page.locator('h1')).toBeVisible()
    const antes = naAbertura.filter(u => /assets\/(Checkout|SchoolForm|BookForm|AdminLayout)/.test(u))
    expect(antes, 'código carregado antes da hora').toEqual([])
    expect(pedidos.filter(u => u.includes('fonts.g'))).toEqual([])
  })
})
