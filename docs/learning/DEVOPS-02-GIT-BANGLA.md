# Git for DevOps (Bangla)

> শুধু commit/push না — branching, rebase, conflict, hook।

## Daily flow

```bash
git status              # state
git add file.cs         # stage
git commit -m "msg"
git push origin branch
git pull
```

## Branches

```bash
git branch                          # list
git checkout -b feat/new-feature    # create + switch
git switch main                     # switch
git branch -d old-branch            # delete
```

## Merge vs Rebase

| | merge | rebase |
|---|---|---|
| History | preserves branches | linear |
| Commits | adds merge commit | replays commits |
| Conflicts | one place | each commit |
| Public branch? | safe | NO (force push লাগে) |

```bash
git merge feature        # main এ থেকে
git rebase main          # feature এ থেকে
```

## Conflict resolution

```bash
git pull
# Auto-merge failed
# Open file, fix <<<<<<< markers
git add file
git commit
```

## Undo

```bash
git restore file.cs                    # unstaged change discard
git restore --staged file.cs           # unstage
git reset --soft HEAD~1                # last commit undo, keep changes
git reset --hard HEAD~1                # last commit + changes discard (dangerous)
git revert <hash>                      # new commit that reverses
```

## Stash

Half-done কাজ অস্থায়ী রাখা:
```bash
git stash
git switch other-branch
git switch back
git stash pop
```

## Tags

Release marker:
```bash
git tag v1.2.0
git push --tags
```

## .gitignore

কী track না হবে:
```
bin/
obj/
*.lscache
appsettings.Production.json
.env
```

## Git hooks

`.git/hooks/pre-commit` — commit এর আগে script run। Code formatter, linter ইত্যাদি।

Husky (.NET): `dotnet husky` দিয়ে cross-platform hooks।

## Workflows

- **Trunk-based**: সব main এ, small frequent commits
- **GitFlow**: develop + feature + release + hotfix
- **GitHub Flow**: feature branch → PR → main

HMS এ feature branch + PR to `dev2`।

## Common mistake

- Force push to shared branch — collaborator এর কাজ মুছে যায়
- `git add .` সব সময় — secret accidentally commit
- Big binary commit — repo heavy (Git LFS use)
- Vague message ("update") — months পরে কেউ বুঝবে না

## পরবর্তী

- [DEVOPS-03-DOCKER-COMPOSE-BANGLA.md](DEVOPS-03-DOCKER-COMPOSE-BANGLA.md)
