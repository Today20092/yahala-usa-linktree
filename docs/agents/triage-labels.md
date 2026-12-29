# Triage labels

The engineering skills use five canonical triage roles. Their tracker labels are:

| Canonical role    | Frontmatter value | Meaning                                           |
| ----------------- | ----------------- | ------------------------------------------------- |
| `needs-triage`    | `needs-triage`    | Maintainer evaluation is required                 |
| `needs-info`      | `needs-info`      | Waiting for information from the reporter         |
| `ready-for-agent` | `ready-for-agent` | Fully specified and ready for an autonomous agent |
| `ready-for-human` | `ready-for-human` | Requires human implementation or judgment         |
| `wontfix`         | `wontfix`         | Will not be actioned                              |

When a skill names a canonical role, set the ticket's `triage` frontmatter field to the corresponding value.
