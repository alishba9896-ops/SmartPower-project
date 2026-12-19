# CCA evidence matrix (Appendix A of the report)

| ID | Applicable | Specific justification | Evidence location |
| --- | --- | --- | --- |
| CCA1 | Yes | Two-person team; Python (Flask, pandas, NumPy, scikit-learn), React + Recharts, CSV storage, ordinary laptop (no GPU); data limited to one household; resources and limits documented. | Report §5.1, §7, §8; `requirements.txt`; `frontend/package.json` |
| CCA2 | Yes | Conflicts resolved: (a) accuracy vs explainability vs small data, settled by the Model lab comparison, deploying Linear Regression; (b) leakage vs scarce history, settled by chronological split and minimum-history guards; (c) inverter power vs battery energy, settled by a knapsack plan under both limits. | Report §5.4, §9.2, §9.4; Model lab page; `models.py`; `backup_planner.py` |
| CCA3 | Yes | Recursive 7-day forecast with naive baseline and reliability rating; budget projection; what-if simulator; two-plan backup optimiser; carbon estimate. | Report §5, §8, §9.1; `prediction.py`; `services.py`; Recommendations page |
| CCA4 | Yes | Privacy (local storage, export, erase), safety (backup disclaimer, enforced limits), accessibility (skip link, focus styles, labelled controls, reduced motion), environment (CO2 estimate); residual risks listed. | Report §4.4; Settings page; `frontend/src/App.jsx`, `styles.css` |
| CCA5 | Yes | Time-series leakage, compounding recursive-forecast error, labels derived from thresholds, honest reporting when a complex model loses to a simple one. | Report §9.7; `test_smartpower.py`; `test_api.py` |
