import os
import json
import google.generativeai as genai
from datetime import date, timedelta
from django.conf import settings


genai.configure(api_key=settings.GEMINI_API_KEY)


def get_waiting_list_recommendations(waiting_entries, available_date, available_service_name):
    """
    Uses Gemini AI to rank waiting list patients and recommend the best candidate
    for an available appointment slot.
    """
    if not waiting_entries:
        return []

    model = genai.GenerativeModel('gemini-1.5-flash')

    entries_data = []
    for entry in waiting_entries:
        days_waiting = (date.today() - entry.created_at.date()).days
        entries_data.append({
            'id': entry.id,
            'patient_name': entry.patient.full_name,
            'service': entry.service.display_name,
            'preferred_date': str(entry.preferred_date),
            'days_waiting': days_waiting,
            'priority': entry.priority,
            'notes': entry.notes,
        })

    prompt = f"""
You are an AI assistant for Barnabas Dental Clinic. 
An appointment slot became available for: {available_service_name} on {available_date}.

Here are the patients currently on the waiting list:
{json.dumps(entries_data, indent=2)}

Please rank these patients from most recommended (1st) to least recommended for this slot.
Consider: days waiting, preferred date match, urgency/priority level, and fairness.

Respond ONLY with a JSON array in this exact format (no markdown, no extra text):
[
  {{
    "id": <waiting_list_entry_id>,
    "score": <float between 0.0 and 1.0>,
    "reasoning": "<brief explanation>"
  }}
]
"""

    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Strip markdown code blocks if present
        if text.startswith('```'):
            text = text.split('```')[1]
            if text.startswith('json'):
                text = text[4:]
        ranked = json.loads(text.strip())
        return ranked
    except Exception as e:
        print(f"Gemini AI error: {e}")
        # Fallback: rank by days waiting
        return [
            {'id': e['id'], 'score': float(e['days_waiting']) / 100, 'reasoning': 'Ranked by days waiting (AI unavailable)'}
            for e in sorted(entries_data, key=lambda x: x['days_waiting'], reverse=True)
        ]


def get_appointment_suggestions(patient_info, service_name, available_slots):
    """
    Uses Gemini to suggest the best appointment slots for a patient.
    """
    model = genai.GenerativeModel('gemini-1.5-flash')

    prompt = f"""
You are a scheduling assistant for Barnabas Dental Clinic.
Patient: {patient_info}
Service needed: {service_name}
Available slots: {json.dumps(available_slots, indent=2)}

Suggest the top 3 most suitable appointment slots for this patient.
Consider time of day preferences (morning vs afternoon), and general convenience.

Respond ONLY with a JSON array:
[
  {{
    "date": "<YYYY-MM-DD>",
    "start_time": "<HH:MM>",
    "reason": "<brief reason>"
  }}
]
"""

    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith('```'):
            text = text.split('```')[1]
            if text.startswith('json'):
                text = text[4:]
        suggestions = json.loads(text.strip())
        return suggestions[:3]
    except Exception as e:
        print(f"Gemini AI error: {e}")
        return available_slots[:3] if available_slots else []