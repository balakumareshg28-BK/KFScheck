# KFSCheck benchmark (seed 2026)

96 synthetic structured documents: 30 clean and 66 with one injected error.

False alarms on clean documents: 0 of 30. Average check time: 0.4 ms.

| Injected error | Expected finding | Detected |
|---|---|---|
| apr_underreport | APR_MISMATCH | 6/6 |
| hidden_charge | NET_MISMATCH | 6/6 |
| gst_error | GST_CHECK | 6/6 |
| emi_altered | RATE_EMI_INCONSISTENT | 6/6 |
| flat_rate_emi | RATE_EMI_INCONSISTENT | 6/6 |
| schedule_row_tampered | SCHEDULE_ROW_MISMATCH | 6/6 |
| schedule_missing | SCHEDULE_MISSING | 6/6 |
| validity_short | VALIDITY_SHORT | 6/6 |
| proposal_missing | PROPOSAL_NO_MISSING | 6/6 |
| cooling_off_missing | COOLING_OFF_MISSING | 6/6 |
| apr_missing | APR_MISSING | 6/6 |

Scope: this tests the checker on structured fields. It does not measure document reading (OCR/extraction) accuracy.
