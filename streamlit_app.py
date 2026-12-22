"""
Streamlit interface for SmartPower.

Run locally with:
    streamlit run streamlit_app.py
"""

import json
import uuid
from datetime import date

import pandas as pd
import streamlit as st

import data_manager as dm
import sample_data
import services as sv


st.set_page_config(
    page_title="SmartPower",
    page_icon=":zap:",
    layout="wide",
)


def initialize_session():
    if "smartpower_user" not in st.session_state:
        st.session_state.smartpower_user = str(uuid.uuid4())
    dm.set_user_scope(st.session_state.smartpower_user)
    dm.ensure_storage()


initialize_session()

st.markdown(
    """
    <style>
    [data-testid="stMetric"] {
        background: #f5f7fb;
        border: 1px solid #e4e7ec;
        border-radius: 10px;
        padding: 12px;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

st.title("SmartPower")
st.caption("AI-assisted household electricity monitoring and management")

pages = [
    "Dashboard",
    "Appliances",
    "Meter readings",
    "Demand forecast",
    "Usage patterns",
    "Recommendations",
    "Bill estimate",
    "Backup planner",
    "Reports",
    "Model lab",
    "Settings",
]
page = st.sidebar.selectbox("Navigate", pages)

if st.sidebar.button("Load demo data", use_container_width=True):
    if not dm.load_appliances().empty or not dm.load_readings().empty:
        st.sidebar.warning("Demo data can only be loaded into an empty workspace.")
    else:
        dm.save_appliances(sample_data.example_appliances())
        dm.save_readings(sample_data.example_readings(days=120))
        st.sidebar.success("Demo data loaded.")
        st.rerun()


def show_error(error):
    st.error(str(error))


if page == "Dashboard":
    dashboard = sv.dashboard_result()
    cols = st.columns(4)
    cols[0].metric("Appliances", dashboard["appliance_count"])
    cols[1].metric("Meter readings", dashboard["reading_count"])
    cols[2].metric("Estimated monthly kWh", f"{dashboard['estimated_monthly']:,.1f}")
    cols[3].metric(
        "Estimated monthly cost",
        f"{dashboard['monthly_cost']:,.2f}" if dashboard["monthly_cost"] is not None else "Not set",
    )

    left, right = st.columns(2)
    with left:
        st.subheader("Reading history")
        if dashboard["history"]:
            history = pd.DataFrame(dashboard["history"]).set_index("date")
            st.line_chart(history)
        else:
            st.info("Add meter readings or load demo data to begin.")
    with right:
        st.subheader("Top appliances")
        if dashboard["top"]:
            top = pd.DataFrame(dashboard["top"]).set_index("name")
            st.bar_chart(top)
        else:
            st.info("No appliances have been added yet.")

elif page == "Appliances":
    st.subheader("Appliance inventory")
    data = sv.list_appliances()
    if data["appliances"]:
        st.dataframe(pd.DataFrame(data["appliances"]), use_container_width=True)
    else:
        st.info("No appliances added.")

    with st.expander("Add appliance", expanded=not data["appliances"]):
        with st.form("add_appliance"):
            name = st.text_input("Name")
            wattage = st.number_input("Wattage", min_value=0.0, max_value=100000.0, value=100.0)
            quantity = st.number_input("Quantity", min_value=1, max_value=1000, value=1)
            hours = st.number_input("Daily usage hours", min_value=0.0, max_value=24.0, value=1.0)
            importance = st.selectbox("Importance", dm.IMPORTANCE_LEVELS)
            if st.form_submit_button("Add"):
                try:
                    sv.add_appliance({
                        "name": name,
                        "wattage": wattage,
                        "quantity": quantity,
                        "hours": hours,
                        "importance": importance,
                    })
                    st.success("Appliance added.")
                    st.rerun()
                except sv.ValidationError as error:
                    show_error(error)

elif page == "Meter readings":
    st.subheader("Daily meter readings")
    readings = sv.list_readings()
    if readings["readings"]:
        st.dataframe(pd.DataFrame(readings["readings"]), use_container_width=True)
    else:
        st.info("No meter readings recorded.")

    left, right = st.columns(2)
    with left:
        with st.form("add_reading"):
            day = st.date_input("Date", value=date.today())
            kwh = st.number_input("Daily kWh", min_value=0.0, max_value=1000.0, value=20.0)
            overwrite = st.checkbox("Replace an existing reading for this date")
            if st.form_submit_button("Save reading"):
                try:
                    sv.save_reading({"date": day.isoformat(), "kwh": kwh}, overwrite=overwrite)
                    st.success("Reading saved.")
                    st.rerun()
                except (sv.ValidationError, sv.ConflictError) as error:
                    show_error(error)

    with right:
        uploaded = st.file_uploader("Import CSV", type=["csv"])
        overwrite_import = st.checkbox("Replace duplicate dates")
        if uploaded is not None:
            try:
                result = sv.import_readings({"csv": uploaded.getvalue().decode("utf-8"),
                                             "overwrite": overwrite_import})
                st.success(f"Imported {result['imported']} rows; skipped {result['skipped_invalid']} invalid rows.")
                st.rerun()
            except sv.ValidationError as error:
                show_error(error)

elif page == "Demand forecast":
    st.subheader("7-day demand forecast")
    result = sv.prediction_result()
    if result["status"] == "no_data":
        st.info("Add at least 14 usable readings to train the forecast.")
    elif result["status"] == "insufficient":
        st.warning(f"Only {result['usable']} usable readings; {result['needed']} are needed.")
    else:
        st.metric("Reliability", result["reliability"])
        st.metric("7-day total", f"{result['total']:,.2f} kWh")
        st.dataframe(pd.DataFrame(result["forecast"]), use_container_width=True)
        st.line_chart(pd.DataFrame(result["forecast"]).set_index("date")[["kwh"]])

elif page == "Usage patterns":
    st.subheader("Usage pattern detection")
    result = sv.anomaly_result()
    if result["status"] != "ok":
        st.warning(result)
    else:
        st.metric("Accuracy", f"{result['accuracy']:.1%}")
        st.dataframe(pd.DataFrame(result["days"]), use_container_width=True)

    with st.expander("Check a new reading"):
        kwh = st.number_input("Reading kWh", min_value=0.0, max_value=1000.0, value=60.0)
        if st.button("Check"):
            try:
                checked = sv.check_reading({"kwh": kwh})
                if checked["status"] == "ok":
                    st.success(f"{checked['category']} - {checked['confidence']:.1f}% confidence")
                else:
                    st.warning(checked)
            except sv.ValidationError as error:
                show_error(error)

elif page == "Recommendations":
    st.subheader("Energy-saving recommendations")
    result = sv.recommendations_result()
    if result["status"] == "no_appliances":
        st.info("Add appliances to receive recommendations.")
    else:
        st.metric("Estimated daily use", f"{result['estimated_daily']:,.2f} kWh")
        for item in result["recommendations"]:
            st.write(f"- {item}")

elif page == "Bill estimate":
    st.subheader("Electricity bill estimate")
    result = sv.bill_result()
    if result["totals"]:
        cols = st.columns(3)
        cols[0].metric("Daily", f"{result['totals']['daily']:,.2f}")
        cols[1].metric("Weekly", f"{result['totals']['weekly']:,.2f}")
        cols[2].metric("Monthly", f"{result['totals']['monthly']:,.2f}")
        st.dataframe(pd.DataFrame(result["rows"]), use_container_width=True)
    else:
        st.info("Set a tariff and add appliances to estimate a bill.")
    st.caption(result["disclaimer"])

elif page == "Backup planner":
    st.subheader("Power outage backup planner")
    with st.form("backup"):
        inverter = st.number_input("Inverter power (W)", min_value=0.0, max_value=1000000.0, value=3000.0)
        battery = st.number_input("Battery energy (kWh)", min_value=0.0, max_value=100000.0, value=6.0)
        hours = st.number_input("Backup duration (hours)", min_value=0.0, max_value=720.0, value=4.0)
        if st.form_submit_button("Create plan"):
            try:
                result = sv.backup_result({
                    "inverter_w": inverter,
                    "battery_kwh": battery,
                    "hours": hours,
                })
                for plan in result["plans"]:
                    st.subheader(plan["title"])
                    st.write(f"Selected load: {plan['total_w']:,.1f} W")
                    st.write(f"Energy used: {plan['energy_kwh']:,.2f} kWh")
                    if plan["selected"]:
                        st.dataframe(pd.DataFrame(plan["selected"]), use_container_width=True)
                st.warning(result["safety_notes"])
            except sv.ValidationError as error:
                show_error(error)

elif page == "Reports":
    st.subheader("Consumption reports")
    result = sv.reports_result()
    if not result["has_readings"]:
        st.info("Add meter readings to view reports.")
    else:
        stats = result["stats"]
        cols = st.columns(4)
        cols[0].metric("Average kWh", f"{stats['average']:,.2f}")
        cols[1].metric("Minimum kWh", f"{stats['min']:.2f}")
        cols[2].metric("Maximum kWh", f"{stats['max']:.2f}")
        cols[3].metric("30-day CO2 kg", f"{result['co2']['last30_kg']:,.2f}")
        st.line_chart(pd.DataFrame(result["history"]).set_index("date")[["kwh"]])

elif page == "Model lab":
    st.subheader("Permitted model comparison")
    result = sv.model_lab_result()
    if result["status"] == "no_data":
        st.info("Add meter readings to compare models.")
    elif result["status"] == "insufficient":
        st.warning(f"{result['usable']} usable readings; {result['needed']} are needed.")
    else:
        st.caption(result["split"])
        st.subheader("Forecasting models")
        st.dataframe(pd.DataFrame(result["forecasting"]), use_container_width=True)
        if result["classification"]:
            st.subheader("Classification models")
            st.dataframe(pd.DataFrame(result["classification"]), use_container_width=True)
        else:
            st.info(result["classification_note"])

elif page == "Settings":
    st.subheader("Settings and privacy")
    settings = sv.get_settings()
    with st.form("settings"):
        tariff = st.number_input("Tariff", min_value=0.0, max_value=10000.0,
                                 value=float(settings["tariff"] or 0.0))
        currency = st.text_input("Currency", value=settings["currency"])
        budget = st.number_input("Monthly budget (kWh)", min_value=0.0, max_value=1000000.0,
                                 value=float(settings["budget_kwh"] or 0.0))
        if st.form_submit_button("Save"):
            try:
                sv.set_settings({
                    "tariff": tariff or None,
                    "currency": currency,
                    "budget_kwh": budget or None,
                })
                st.success("Settings saved.")
            except sv.ValidationError as error:
                show_error(error)

    col1, col2 = st.columns(2)
    with col1:
        exported = sv.export_all()
        st.download_button(
            "Export all data",
            data=json.dumps(exported, indent=2),
            file_name="smartpower-export.json",
            mime="application/json",
        )
    with col2:
        if st.button("Erase all data", type="secondary"):
            sv.erase_all()
            st.success("All SmartPower data has been erased.")
            st.rerun()
