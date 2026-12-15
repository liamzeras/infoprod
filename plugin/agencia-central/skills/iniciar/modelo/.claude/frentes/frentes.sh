#!/bin/bash
# Ferramenta das frentes da agência (adaptada do Ygg). Rode "bash .claude/frentes/frentes.sh" para ver os comandos.

RAIZ="$(git rev-parse --show-toplevel)" || exit 1
DONOS="$RAIZ/.claude/frentes/donos.txt"

# Comando de teste e ramo base do projeto (TESTE_CMD e BASE).
# shellcheck disable=SC1091
. "$RAIZ/.claude/frentes/config.sh"
BASE="${BASE:-main}"

# Imprime "<frente> [trava]" do primeiro padrão que casar com o arquivo.
dono_de() {
	local alvo="$1"
	local padrao frente trava
	while read -r padrao frente trava; do
		[ -z "$padrao" ] && continue
		case "$padrao" in \#*) continue ;; esac
		# shellcheck disable=SC2254
		case "$alvo" in
			$padrao) echo "$frente $trava"; return 0 ;;
		esac
	done < "$DONOS"
	return 1
}

# Arquivos que o ramo mudou desde que saiu da base, mais o que ainda está sem commit na cópia atual.
arquivos_mudados() {
	local base="$1"
	{
		git diff --name-only "$(git merge-base "$base" HEAD)" HEAD
		git diff --name-only HEAD
		git ls-files --others --exclude-standard
	} | sort -u
}

cmd_dono() {
	local resultado
	if resultado="$(dono_de "$1")"; then echo "$1 -> $resultado"; else echo "$1 -> SEM DONO"; return 1; fi
}

# Confere se todo arquivo do projeto tem dono e mostra quantos cada frente tem.
cmd_verificar() {
	local orfaos=0 arquivo resultado contagem=""
	while read -r arquivo; do
		[ -z "$arquivo" ] && continue
		if resultado="$(dono_de "$arquivo")"; then
			contagem="$contagem${resultado%% *}"$'\n'
		else
			echo "SEM DONO: $arquivo"
			orfaos=$((orfaos + 1))
		fi
	done <<< "$(cd "$RAIZ" && git ls-files -co --exclude-standard)"
	printf '%s' "$contagem" | sort | uniq -c | sort -rn
	echo "Arquivos sem dono: $orfaos"
	[ "$orfaos" -eq 0 ]
}

# Lista o que a frente mexeu fora da própria área e quais travas ela tocou.
cmd_fora() {
	local frente="$1" base="${2:-$BASE}" problemas=0 arquivo resultado dono trava
	while read -r arquivo; do
		[ -z "$arquivo" ] && continue
		resultado="$(dono_de "$arquivo")" || { echo "SEM DONO: $arquivo"; problemas=$((problemas + 1)); continue; }
		read -r dono trava <<< "$resultado"
		if [ "$trava" = "trava" ]; then
			echo "TRAVA:    $arquivo (dono: $dono) -> precisa de reserva no quadro"
			problemas=$((problemas + 1))
		elif [ "$dono" != "$frente" ]; then
			echo "FORA:     $arquivo (dono: $dono)"
			problemas=$((problemas + 1))
		fi
	done <<< "$(arquivos_mudados "$base")"
	echo "Avisos da frente $frente: $problemas"
	[ "$problemas" -eq 0 ]
}

# Mostra os arquivos alterados por mais de um ramo ainda não juntado à base.
cmd_colisoes() {
	local base="${1:-$BASE}" ramo
	local repetidos
	repetidos="$(
		for ramo in $(git for-each-ref --format='%(refname)' --no-merged "$base" refs/heads/); do
			git diff --name-only "$(git merge-base "$base" "$ramo")" "$ramo" | sed "s|\$| ${ramo#refs/heads/}|"
		done | sort | awk '{ ramos[$1] = ramos[$1] " " $2; total[$1]++ } END { for (a in total) if (total[a] > 1) print a " ->" ramos[a] }'
	)"
	if [ -z "$repetidos" ]; then
		echo "Nenhuma colisão entre ramos abertos."
		return 0
	fi
	echo "$repetidos"
	return 1
}

# Cópia nova só tem o que está no git: dependências e arquivos gerados precisam ser refeitos nela.
cmd_preparar() {
	[ -z "${PREPARAR_CMD:-}" ] && return 0
	(cd "$RAIZ" && eval "$PREPARAR_CMD")
}

cmd_teste() {
	if [ -z "${TESTE_CMD:-}" ]; then
		echo "TESTE_CMD está vazio em .claude/frentes/config.sh: este projeto não tem teste automático."
		return 3
	fi
	(cd "$RAIZ" && eval "$TESTE_CMD")
}

case "$1" in
	dono) cmd_dono "$2" ;;
	verificar) cmd_verificar ;;
	fora) cmd_fora "$2" "$3" ;;
	colisoes) cmd_colisoes "$2" ;;
	preparar) cmd_preparar ;;
	teste) cmd_teste ;;
	*)
		echo "Uso: bash .claude/frentes/frentes.sh <comando>"
		echo "  dono <arquivo>         diz de qual frente é o arquivo"
		echo "  verificar              confere se todo arquivo do projeto tem dono"
		echo "  fora <frente> [base]   lista o que a frente mexeu fora da área dela"
		echo "  colisoes [base]        lista arquivos alterados por mais de um ramo aberto"
		echo "  preparar               deixa uma cópia nova pronta para rodar"
		echo "  teste                  roda o teste do projeto nesta cópia"
		exit 2
		;;
esac
