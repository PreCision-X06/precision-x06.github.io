#!/usr/bin/env bash
# Arşiv kaydını main'e iter; aynı anda başka iş kaydettiyse güncelleyip yeniden dener (en çok 8 kez)
for D in 1 2 3 4 5 6 7 8; do
  git pull -q --rebase -X theirs && git push -q && exit 0
  git rebase --abort 2>/dev/null
  echo "kayıt çakıştı, $D. deneme"; sleep $((D * 3 + RANDOM % 8))
done
echo "main'e kaydedilemedi"; exit 1
