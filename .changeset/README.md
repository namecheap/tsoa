# Changesets

A pull request that should produce a release adds a changeset: run `yarn changeset`, pick the bump and describe the change. The three packages share one version, so naming one of them is enough.

After the pull request is merged, the Release workflow opens or updates the `chore: version packages` pull request. Merging that pull request publishes the new version to npm.

The repo is in prerelease mode (`pre.json`, tag `rc`), so versions are `7.0.0-rc.N`. Run `yarn changeset pre exit` in a pull request to make the next version the stable one.
