# Segurança

Não publique vulnerabilidades, credenciais ou dados pessoais em issues. Faça o relato ao mantenedor por canal privado.

## Checklist de produção

- `NODE_ENV=production`
- `JWT_SECRET` e `METRICS_TOKEN` independentes, aleatórios e com 32+ caracteres
- `EMAIL_DELIVERY_MODE=resend` e domínio de envio verificado
- `ENABLE_API_DOCS=false`
- `CORS_ORIGINS` limitado às origens web necessárias
- URLs PostgreSQL com TLS e usuário de privilégio mínimo
- logs centralizados sem corpos, Authorization ou tokens
- alertas para `/health/ready`, taxa de 5xx e latência

## Rotação e incidentes

Em suspeita de vazamento, troque `JWT_SECRET`, `METRICS_TOKEN`, credenciais do PostgreSQL e chave do provedor de e-mail. A troca de senha já revoga todos os refresh tokens do usuário.

## Verificação

```bash
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
npm audit --omit=dev --audit-level=high
```
