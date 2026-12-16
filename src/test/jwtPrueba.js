// GENERA UN JWT DE PRUEBA CON VENCIMIENTO (exp)
// No está firmado: el frontend solo lee exp; la firma la valida el backend.
function base64Url(objeto) {
  return btoa(JSON.stringify(objeto)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

export function jwtPrueba({ minutos = 60, ...claims } = {}) {
  const exp = Math.floor(Date.now() / 1000) + Math.round(minutos * 60)
  return `${base64Url({ alg: 'HS512' })}.${base64Url({ sub: 'prueba@perfulandia.cl', exp, ...claims })}.firma-de-prueba`
}
