import { test, expect, expectNoHorizontalScroll } from './mock'

// Toda página pública precisa: abrir sem erro, ter título, caber na tela do celular
// e ter saída (menu e logo levando de volta ao início).
const ROTAS: [string, RegExp][] = [
  ['/', /lista do colégio|Livros e papelaria|Preços especiais/],
  ['/catalogo', /Catálogo/],
  ['/catalogo?ofertas=1', /Ofertas/],
  ['/catalogo?q=matematica', /Resultados para/],
  ['/catalogo?categoria=didaticos', /Didáticos/],
  ['/livro/b1', /Matemática Bianchini 6/],
  ['/livro/nao-existe', /Livro não encontrado/],
  ['/escolas', /Listas escolares/],
  ['/escolas/colegio-prevest', /Colégio Prevest/],
  ['/escolas/nao-existe', /Colégio não encontrado/],
  ['/carrinho', /carrinho está vazio/],
  ['/contato', /Contato/],
  ['/entrar', /Entrar/],
  ['/pagina-que-nao-existe', /Página não encontrada/],
]

for (const [rota, titulo] of ROTAS) {
  test.describe(`Página ${rota}`, () => {
    test('abre sem erro e cabe na tela', async ({ page, mock: _ }) => {
      await page.goto(rota)
      await expect(page.locator('h1').first()).toContainText(titulo)
      await expectNoHorizontalScroll(page)
    })

    test('tem saída: menu e logo voltam ao início', async ({ page, mock: _ }) => {
      await page.goto(rota)
      await expect(page.locator('h1').first()).toBeVisible()
      await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeVisible()
      await expect(page.locator('header').getByRole('link', { name: /^Carrinho/ })).toBeVisible()
      await page.getByRole('link', { name: /página inicial/ }).first().click()
      await expect(page).toHaveURL(/\/$/)
    })
  })
}
