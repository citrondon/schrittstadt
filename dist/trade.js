export const goods = [
  ['Holz', 5],
  ['Stein', 5],
  ['Nahrung', 5],
  ['Gold', 15],
]
export function advanceTrade(c, d, note) {
  const route = c.tradeRoute
  if (!route) return
  route.meters = Math.round((route.meters + d) * 1e9) / 1e9
  while (route.meters >= 500) {
    route.meters -= 500
    const [key, amount] = goods[route.deliveries++ % 4]
    c.stock[key] += amount
    note(c, 'Partnerstadt · +' + amount + ' ' + key)
  }
}
