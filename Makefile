# Orchestration & Release Makefile for @comify.art/thuli
# Location: comify.art/thuli/

SHELL := bash
.SHELLFLAGS := -eu -o pipefail -c
.DEFAULT_GOAL := help

VERSION ?= $(shell node -p "require('./package.json').version")

.PHONY: help
help: ## Show this help message
	@printf "💧 \033[1;35m@comify.art/thuli Workspace\033[0m\n"
	@printf "Shared React UI components, services, and publishing automation.\n\n"
	@printf "\033[1;34mCurrent Version:\033[0m v%s\n\n" "$(VERSION)"
	@printf "\033[1;34mUsage:\033[0m\n"
	@printf "  make <target>\n\n"
	@grep -E '^[-a-zA-Z0-9_]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2}'
	@printf "\n"

# --- Development & Quality ---
.PHONY: install
install: ## Setup: Install dependencies
	npm install

.PHONY: type-check
type-check: ## Quality: Verify TypeScript types (tsc --noEmit)
	npm run type-check

.PHONY: test
test: ## Quality: Run unit test suite (Vitest)
	npm test

.PHONY: test-watch
test-watch: ## Quality: Run Vitest in interactive watch mode
	npm run test:watch

.PHONY: build
build: ## Build: Clean, compile TypeScript, and build Tailwind CSS bundle
	npm run build

.PHONY: package
package: ## Build: Compile and package release tarball to dist/
	npm run package

.PHONY: sample
sample: ## Sample: Build reference app in samples/simple-app
	cd samples/simple-app && npm run build

.PHONY: clean
clean: ## Cleanup: Remove dist/ and build artifacts
	npm run clean

# --- Publishing & GitHub Release Automation ---
.PHONY: release
release: ## Publish: Tag HEAD as v$(VERSION), push tag, package, and create GitHub Release (triggers OIDC publish)
	@VER="$(VERSION)"; \
	if [ -z "$$VER" ]; then VER="$$(node -p "require('./package.json').version")"; fi; \
	if gh release view "v$$VER" >/dev/null 2>&1; then \
		printf "❌ GitHub Release v%s already exists. Bump package.json version first.\n" "$$VER"; \
		exit 1; \
	fi; \
	printf "🏷️  Tagging HEAD as v%s...\n" "$$VER"; \
	git tag -f "v$$VER" HEAD; \
	printf "🚀 \033[1;34mPushing tag v%s to origin...\033[0m\n" "$$VER"; \
	git push origin "v$$VER"; \
	printf "📦 \033[1;34mPackaging release tarball for v%s...\033[0m\n" "$$VER"; \
	npm run package; \
	printf "🏷️  \033[1;32mCreating GitHub Release thuli-v%s...\033[0m\n" "$$VER"; \
	gh release create "v$$VER" "dist/comify.art-thuli-$$VER.tgz" \
		--title "thuli-v$$VER" \
		--generate-notes; \
	printf "\n✨ \033[1;32mRelease thuli-v%s created on GitHub!\033[0m\n" "$$VER"; \
	printf "🔒 \033[1;35mGitHub Action 'Publish to npmjs.org' triggered via Trusted Publishing OIDC.\033[0m\n\n"

.PHONY: pr-release
pr-release: ## Ship: Branch, commit, open PR, wait for manual merge, release, and watch npm publish
	@printf "\n\033[1;36m━━━ Step 1/5: Prepare branch & commit ━━━\033[0m\n"
	@BRANCH="$$(git rev-parse --abbrev-ref HEAD)"; \
	if [ "$$BRANCH" = "main" ]; then \
		BRANCH="release/v$(VERSION)"; \
		git checkout -b "$$BRANCH"; \
	fi; \
	if [ -n "$$(git status --porcelain)" ]; then \
		git add -A; \
		git commit -m "$${MSG:-chore(release): v$(VERSION)}"; \
	fi; \
	git push -u origin "$$BRANCH"; \
	printf "\n\033[1;36m━━━ Step 2/5: Open PR & await manual approval/merge ━━━\033[0m\n"; \
	PR_URL="$$(gh pr view --json url -q .url 2>/dev/null || true)"; \
	if [ -z "$$PR_URL" ]; then \
		PR_URL="$$(gh pr create --base main --head "$$BRANCH" --title "Release v$(VERSION)" --body "Automated release PR for v$(VERSION).")"; \
	fi; \
	printf "🔗 PR ready: %s\n" "$$PR_URL"; \
	printf "👉 Action required: Open the PR link above on GitHub, approve it, and click Merge.\n"; \
	printf "⏳ Waiting for PR to be merged into main...\n"; \
	until [ "$$(gh pr view "$$PR_URL" --json state -q .state)" = "MERGED" ]; do \
		STATE="$$(gh pr view "$$PR_URL" --json state -q .state)"; \
		if [ "$$STATE" = "CLOSED" ]; then \
			printf "❌ PR was closed without merging.\n"; exit 1; \
		fi; \
		sleep 5; \
	done; \
	printf "✅ PR merged!\n\n"; \
	printf "\033[1;36m━━━ Step 3/5: Sync main, tag & create GitHub Release ━━━\033[0m\n"; \
	git checkout main && git pull --ff-only origin main; \
	VER="$$(node -p "require('./package.json').version")"; \
	$(MAKE) release VERSION="$$VER"; \
	printf "\033[1;36m━━━ Step 4/5: Watch GitHub Actions publish workflow for v%s ━━━\033[0m\n" "$$VER"; \
	RUN_ID=""; \
	for i in 1 2 3 4 5 6 7 8 9 10 11 12; do \
		RUN_ID="$$(gh run list --workflow=publish.yml --branch "v$$VER" --limit 1 --json databaseId -q '.[0].databaseId' 2>/dev/null || true)"; \
		if [ -n "$$RUN_ID" ]; then break; fi; \
		sleep 5; \
	done; \
	if [ -z "$$RUN_ID" ]; then \
		printf "❌ Timed out waiting for publish.yml workflow run for v%s.\n" "$$VER"; \
		exit 1; \
	fi; \
	gh run watch "$$RUN_ID" --exit-status; \
	printf "\n\033[1;36m━━━ Step 5/5: Verify @comify.art/thuli@%s on npmjs.org ━━━\033[0m\n" "$$VER"; \
	printf "⏳ Waiting for npm registry propagation...\n"; \
	until [ "$$(npm view "@comify.art/thuli@$$VER" version 2>/dev/null || true)" = "$$VER" ]; do \
		sleep 5; \
	done; \
	printf "🎉 @comify.art/thuli@%s is live on npm: https://www.npmjs.com/package/@comify.art/thuli\n\n" "$$VER"

.PHONY: release-patch
release-patch: ## Release: Bump patch version (x.x.+1) and publish release
	npm version patch
	$(MAKE) release

.PHONY: release-minor
release-minor: ## Release: Bump minor version (x.+1.0) and publish release
	npm version minor
	$(MAKE) release

.PHONY: release-major
release-major: ## Release: Bump major version (+1.0.0) and publish release
	npm version major
	$(MAKE) release
