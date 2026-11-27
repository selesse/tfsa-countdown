# 1Password template for .env. script/deploy renders this with `op inject`
# and caches the result in .env (gitignored). Run `script/deploy --refresh`
# after changing the "tfsa-countdown" item in the "Home Infra" vault.
DEPLOY_HOST={{ op://Home Infra/tfsa-countdown/DEPLOY_HOST }}
DEPLOY_PATH={{ op://Home Infra/tfsa-countdown/DEPLOY_PATH }}
PORT={{ op://Home Infra/tfsa-countdown/PORT }}
