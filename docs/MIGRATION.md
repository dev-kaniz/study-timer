# Migration from FocusFlow v3.6

The v4 schema uses isolated `ff_` tables and does not modify StudyTube tables. Existing localStorage data should be exported from v3.6 as JSON before importing. The importer must validate each record, preserve original timestamps, reject malformed YouTube IDs, and deduplicate by user/video/session identifiers. Guest records remain on-device until the signed-in user explicitly approves migration. No automatic destructive localStorage cleanup is performed.
