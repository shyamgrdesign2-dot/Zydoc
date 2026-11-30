// Source: DHSPL-Tatvacare/zyvleor-document-extractor-frontend, prod, b30d71f.
// These are schema instructions, not extracted patient data. Preserve their nested structure.
const PRESCRIPTION_SAMPLE_SCHEMA = {
  patient_info: {
    patient_name: {
      type: 'string',
      description: 'Patients full name as written on prescription',
    },
  },
  doctor_info: {
    doctor_name: {
      type: 'string',
      description: "Doctor's full name",
    },
  },
  medical_info: {
    medicines: {
      type: 'array',
      description: 'List of prescribed medicines with detailed information',
      items: {
        type: 'object',
        properties: {
          medicine_name: {
            type: 'string',
            description:
              'Extract ONLY the medicine name as written, without dosage, unit, frequency, or form (tablet/syrup). Do NOT combine name and dosage. Do NOT infer brand names or expand text. Use exactly the visible characters from the prescription.',
          },
          medicine_dosage: {
            type: 'string',
            description:
              'Extract ONLY the numeric dosage and unit exactly as written .',
          },
        },
      },
    },
  },
  clinic_info: {
    clinic_name: {
      type: 'string',
      description: 'Name of the clinic or hospital',
    },
    clinic_address: {
      type: 'string',
      description: 'Address of the clinic or hospital',
    },
    clinic_contact_number: {
      type: 'array',
      description:
        'Contact number of the clinic or hospital as strings (not numbers). Each phone number should be a string in quotes.',
    },
  },
  is_valid_prescription: {
    type: 'boolean',
    description: 'Should return true or false for valid prescription',
  },
};

const INDONESIAN_PRESCRIPTION_SAMPLE_SCHEMA = {
  patient_info: {
    patient_name: {
      type: 'string',
      description:
        "Patient full name as written on the prescription. Often follows a 'Pro' label, but extract the name even when unlabeled or grouped with a doctor's signature/sticker box.",
    },
    patient_mrn: {
      type: 'string',
      description:
        'Patient medical record number / ID, if written (often near the patient sticker box). Empty string if not present.',
    },
    drug_allergy_status: {
      type: 'string',
      enum: ['yes', 'no', ''],
      description:
        "Whether a drug allergy is marked under 'Alergi Obat'. 'Tidak' checked means no. 'Ya' checked means yes. Empty string if neither box is marked.",
    },
    patient_age: {
      "type": "string",
      "description": "Patient age as written in the document. Empty string if not present. Do not infer."
    }
  },
  doctor_info: {
    doctor_name: {
      type: 'string',
      description: 'Doctor full name as written',
    },
  },
  prescription_info: {
    prescription_date: {
      type: 'date',
      description: "Date written next to 'Tanggal'. Format yyyy-mm-dd.",
    },
  },
  clinic_info: {
    clinic_name: {
      type: 'string',
      description: 'Name of the hospital or clinic from the letterhead.',
    },
    clinic_address: {
      type: 'string',
      description: 'Address of the hospital or clinic from the letterhead.',
    },
    clinic_contact_number: {
      type: 'array',
      description:
        'Phone/fax numbers of the hospital or clinic from the letterhead, as strings.',
    },
  },
  medical_info: {
    medicines: {
      type: 'array',
      description:
        'Extract one object per R/ order in top-to-bottom order. A compounded R/ block containing multiple ingredients is one medicine order, not multiple medicine objects.',
      items: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description:
              "Medicine or product name exactly as written. For a compounded order without a product name, join the written ingredient names using ' + '.",
          },
          salt: {
            type: 'string',
            description:
              'Salt, composition, or compounded ingredient details exactly as written. Empty string if not written. Neverinfer composition from the medicine name.',
          },
          strength: {
            type: 'string',
            description:
              'Strength exactly as written, including combination strengths such as 5/1000. Never infer it.',
          },
          drug_form: {
            type: 'string',
            enum: [
              'tablet',
              'capsule',
              'injection',
              'syrup',
              'drops',
              'cream',
              'gel',
              'ointment',
              'inhaler',
              'patch',
              'powder',
              'suspension',
              'other',
              '',
            ],
            description:
              'Physical dosage form only when written or clearly abbreviated, such as tab, caps, oint, or pulv. Empty string if absent.',
          },
          dispense_quantity: {
            type: 'string',
            description:
              'Quantity written after No., normalized to Arabic digits when clearly readable. For example I becomes 1, XV becomes 15, and XXX becomes 30. Empty string if absent or unclear. Ruled-off Roman numerals are valid quantities, not crossed-out text.',
          },
          frequency: {
            type: 'string',
            enum: [
              'once daily',
              'twice daily',
              'thrice daily',
              'four times daily',
              'five times daily',
              'six times daily',
              'hourly',
              'interval',
              'as needed',
              'stat',
              'other',
            ],
            description: 'Normalized frequency. Empty string if absent or unclear.',
          },
          duration: {
            type: 'string',
            description:
              'Explicit duration number only. Empty string if duration is not written. Never default to 30 and never calculate duration from dispense quantity.',
          },
          duration_unit: {
            type: 'string',
            enum: ['days', 'weeks', 'months', ''],
            description: 'Explicit duration unit only. Empty string if not written.',
          },
          dose_per_administration: {
            type: 'string',
            description:
              'Dose taken per single administration, from the token immediately after the frequency (e.g. dd) marker — independent of frequency, time-of-day, and PRN status. Normalize Roman numerals and fractions to a numeric string (I=1, II=2, ½=0.5). Empty string if not written, or if the order specifies more than one dose size across different day ranges.',
            pattern: '^\\d+(\\.\\d+)?$',
          },
          dose_schedule: {
            type: 'array',
            description:
              'Per-slot dose breakdown only when a time of day is explicitly written, such as pagi, siang, sore, malam, bedtime, or a pattern such as 1-0-1. Do not invent slots from 1 dd, 2 dd, or 3 dd alone. Return an empty array when no time-of-day slot is written or when frequency is PRN, SOS, or stat.',
            items: {
              type: 'object',
              properties: {
                slot: {
                  type: 'string',
                  enum: ['morning', 'afternoon', 'evening', 'night'],
                  description:
                    'Explicit time-of-day slot. Pagi is morning, siang is afternoon, sore is evening, and malam or bedtime is night.',
                },
                dose_size: {
                  type: 'string',
                  description:
                    'Dose for this explicit slot as a numeric string. Convert I to 1, II to 2, and fractions to decimals.Do not include units.',
                  pattern: '^\\d+(\\.\\d+)?$',
                },
                food_relation: {
                  type: 'string',
                  enum: [
                    'before food',
                    'after food',
                    'with food',
                    'empty stomach',
                    '',
                  ],
                  description:
                    'Normalize only an explicitly written food instruction: a.c. is before food, p.c. is after food, and d.c. is with food. Empty string if absent.',
                },
              },
              required: ['slot', 'dose_size'],
            },
          },
        },
      },
    },
    "subjective": {
      "type": "array",
      "description": "Extract information written under S / Subjective, including complaints, symptoms, duration, associated symptoms, and relevant patient-reported history. Keep each distinct statement as an array item. Do not infer.",
      "items": {
        "type": "string"
      }
    },
    "objective": {
      "type": "array",
      "description": "Extract non-vital findings written under O / Objective, including physical examination and observed clinical findings. Keep each distinct finding as an array item. Extract vital signs separately under vital_signs. Do not infer.",
      "items": {
        "type": "string"
      }
    },
    "vital_signs": {
      "type": "array",
      "description": "Extract all vital signs and physiological measurements explicitly written in the document. Include measurements such as blood pressure, heart rate or pulse, respiratory rate, temperature, oxygen saturation, weight, height, BMI, GCS, and other explicitly documented measurements. Keep each vital sign as a separate object. Never infer, calculate, or derive a value that is not written.",
      "items": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string",
            "description": "Vital sign or measurement name exactly as represented, normalized to a clear name when the abbreviation is unambiguous, such as TD or BP to blood pressure, HR to heart rate, RR to respiratory rate, and T or suhu to temperature."
          },
          "value": {
            "type": "string",
            "description": "Vital sign value exactly as written. Preserve compound values such as 120/80. Empty string if the value is unclear."
          },
          "unit": {
            "type": "string",
            "description": "Unit explicitly written or clearly represented by the vital sign notation, such as mmHg, bpm, breaths/min, °C, %, kg, or cm. Empty string if absent or unclear."
          }
        }
      }
    },
    "assessment": {
      "type": "array",
      "description": "Extract all assessments, diagnoses, clinical impressions, suspected conditions, differential diagnoses, or conclusions documented by the healthcare provider. Keep separate assessments as separate array items. Extract only what is written and never infer a diagnosis from symptoms, medicines, examination findings, or other information.",
      "items": {
        "type": "string"
      }
    },
    "plan": {
      "type": "array",
      "description": "Extract all documented clinical plans, including treatment instructions, medication plans, procedures, investigations, laboratory tests, imaging, referrals, follow-up instructions, monitoring instructions, patient advice, and other planned actions. Keep separate plan items as separate array items. Medicines should continue to be extracted separately under medicines even when they also appear under the written Plan section. Do not infer planned actions that are not written.",
      "items": {
        "type": "string"
      }
    }
  },
  additional_information: {
    "type": "array",
    "description": "Extract relevant information that does not fit any other field. Keep separate items separate. Do not duplicate or infer.",
    "items": {
      "type": "string"
    }
  }
};

const INVOICE_SAMPLE_SCHEMA = {
  invoice_metadata: {
    invoice_number: {
      type: 'string',
      description: 'Invoice number or bill reference number',
    },
    invoice_date: {
      type: 'date',
      description:
        'Date when the invoice was issued. Format: yyyy-mm-dd (e.g., 2024-01-15)',
    },
    contact_number: {
      type: 'array',
      description:
        'Contact number of the clinic or hospital as strings (not numbers). Each phone number should be a string in quotes.',
    },
  },
  patient_provider_details: {
    patient_name: {
      type: 'string',
      description: "Patient's full name as written on invoice",
    },
    clinic_name: {
      type: 'string',
      description: 'Name of the hospital, clinic, or healthcare provider',
    },
    clinic_address: {
      type: 'string',
      description: 'Address of the healthcare provider',
    },
    doctor_name: {
      type: 'string',
      description: "Doctor's name (if mentioned on invoice)",
    },
  },
  billing_info: {
    line_items: {
      type: 'object',
      description: 'Categorized list of services/products grouped by type',
      properties: {
        lab_tests: {
          type: 'array',
          description:
            'List of ALL unique diagnostic tests, laboratory procedures, and imaging studies (X-ray, USG, MRI, CT, blood tests, pathology tests, etc.) aggregated from ALL processed invoices. Merge only exact duplicates (same name and unit cost) by summing quantity and total. If prices differ, keep as separate items.',
          items: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description:
                  "Name of the diagnostic test or lab procedure (e.g., 'USG-Whole Abdomen', 'X-ray-Chest', 'Complete Blood Count')",
              },
              unit_cost: {
                type: 'number',
                description:
                  'Cost per unit of the test/procedure',
              },
              quantity: {
                type: 'number',
                description:
                  'Number of units/quantity of the test/procedure (usually 1 for diagnostic tests)',
              },
              total: {
                type: 'number',
                description:
                  'Total cost for this test/procedure (unit_cost × quantity)',
              },
            },
          },
        },
        medicines: {
          type: 'array',
          description:
            'List of ALL unique medications, pharmaceutical items, drugs, tablets, syrups, injections, medical supplies, or health products aggregated from ALL processed invoices. Merge only exact duplicates (same name and unit cost) by summing quantity and total. If prices differ, keep as separate items.',
          items: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description:
                  'Name of the medicine or pharmaceutical item',
              },
              unit_cost: {
                type: 'number',
                description:
                  'Cost per unit of the medicine',
              },
              quantity: {
                type: 'number',
                description:
                  'Total merged quantity across all invoices',
              },
              total: {
                type: 'number',
                description:
                  'Total merged cost for this medicine (unit_cost × quantity or sum of totals)',
              },
            },
          },
        },
        others: {
          type: 'array',
          description:
            "List of ALL unique other medical services (consultation fees, room charges, nursing charges, equipment charges, administrative fees, discounts, etc.) aggregated from ALL processed invoices. Merge only exact duplicates (same name and unit cost) by summing quantity and total. If prices differ, keep as separate items. IMPORTANT: Include discounts as negative line items (e.g., 'Discount' with negative unit_cost and total values).",
          items: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                description:
                  'Name of the other medical service or charge',
              },
              unit_cost: {
                type: 'number',
                description:
                  'Cost per unit of the service',
              },
              quantity: {
                type: 'number',
                description:
                  'Number of units/quantity of the service',
              },
              total: {
                type: 'number',
                description:
                  'Total cost for this service (unit_cost × quantity)',
              },
            },
          },
        },
      },
    },
    gross_total: {
      type: 'number',
      description: 'Gross total amount before adjustments',
    },
    tax_amount: {
      type: 'number',
      description: 'Tax amount (if any)',
    },
    discount_amount: {
      type: 'number',
      description: 'Total discount or adjustment amount',
    },
    final_amount: {
      type: 'number',
      description:
        'Final amount paid after all adjustments',
    },
  },
};


export const extractionTemplates: Record<string, Record<string, unknown>> = {prescription:PRESCRIPTION_SAMPLE_SCHEMA, indonesian_prescription:INDONESIAN_PRESCRIPTION_SAMPLE_SCHEMA, invoice:INVOICE_SAMPLE_SCHEMA};
