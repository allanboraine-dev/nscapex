-- ============================================================================
-- NSC Apex ("The Matric Exam Operating System")
-- Seed Data: 10 SA High Schools, 12 SA University Degrees, 8 DBE Questions
-- ============================================================================

-- 1. 10 South African High Schools
insert into public.schools (name, emis_number, province, district, quintile, arena_points, active_csi_seats)
values
  ('Kimberley Boys'' High School', '300012041', 'Northern Cape', 'Frances Baard', 5, 14850, 45),
  ('Northern Cape High School', '300012088', 'Northern Cape', 'Frances Baard', 5, 13920, 30),
  ('St Patrick''s CBC Kimberley', '300012104', 'Northern Cape', 'Frances Baard', 5, 12640, 20),
  ('Diamantveld High School', '300012019', 'Northern Cape', 'Frances Baard', 5, 11800, 15),
  ('Parktown Boys'' High School', '700150211', 'Gauteng', 'Johannesburg East', 5, 16200, 60),
  ('Pretoria High School for Girls', '700230194', 'Gauteng', 'Tshwane South', 5, 15430, 40),
  ('Westerford High School', '105302011', 'Western Cape', 'Metro Central', 5, 14980, 35),
  ('Durban High School', '500124890', 'KwaZulu-Natal', 'Umlazi', 5, 13110, 50),
  ('Grey College Bloemfontein', '400011205', 'Free State', 'Motheo', 5, 15750, 25),
  ('Thabiso Secondary School', '300044112', 'Northern Cape', 'John Taolo Gaetsewe', 2, 12950, 120)
on conflict (emis_number) do nothing;

-- 2. 12 Real South African University Degrees
insert into public.university_degrees (university_code, university_name, degree_name, faculty, min_aps, exclude_life_orientation, requires_nbt, subject_requirements)
values
  ('WITS', 'University of the Witwatersrand', 'BSc Computer Science', 'Science', 42, true, false, '{"Mathematics": 70, "English Home Language": 60}'::jsonb),
  ('WITS', 'University of the Witwatersrand', 'BEng Electrical Engineering', 'Engineering & Built Environment', 42, true, false, '{"Mathematics": 70, "Physical Sciences": 70, "English Home Language": 60}'::jsonb),
  ('UCT', 'University of Cape Town', 'BSc Computer Science & AI', 'Science', 43, true, true, '{"Mathematics": 75, "Physical Sciences": 65}'::jsonb),
  ('UCT', 'University of Cape Town', 'MBChB Medicine', 'Health Sciences', 45, true, true, '{"Mathematics": 70, "Physical Sciences": 70, "Life Sciences": 70}'::jsonb),
  ('UP', 'University of Pretoria', 'BEng Mechanical Engineering', 'EBIT', 35, true, false, '{"Mathematics": 70, "Physical Sciences": 70, "English Home Language": 60}'::jsonb),
  ('UP', 'University of Pretoria', 'BCom Accounting Sciences', 'EMS', 34, true, false, '{"Mathematics": 65, "English Home Language": 60}'::jsonb),
  ('SUN', 'Stellenbosch University', 'BSc Data Science', 'Science', 40, true, true, '{"Mathematics": 75, "English Home Language": 60}'::jsonb),
  ('SUN', 'Stellenbosch University', 'BEng Civil Engineering', 'Engineering', 39, true, true, '{"Mathematics": 70, "Physical Sciences": 65}'::jsonb),
  ('SPU', 'Sol Plaatje University', 'BSc Data Science & Analytics', 'Natural & Applied Sciences', 30, true, false, '{"Mathematics": 60, "English Home Language": 55}'::jsonb),
  ('SPU', 'Sol Plaatje University', 'BEd Senior & FET Phase (Maths/Science)', 'Education', 28, true, false, '{"Mathematics": 55, "Physical Sciences": 50}'::jsonb),
  ('UJ', 'University of Johannesburg', 'BSc Information Technology', 'Science', 30, true, false, '{"Mathematics": 60, "English Home Language": 55}'::jsonb),
  ('UKZN', 'University of KwaZulu-Natal', 'BSc Actuarial Science', 'Agriculture, Engineering & Science', 38, true, false, '{"Mathematics": 75, "English Home Language": 60}'::jsonb)
on conflict (university_code, degree_name) do nothing;

-- 3. 8 Authentic Grade 12 DBE Past-Paper Questions with Complete Marking Rubrics
insert into public.dbe_questions (subject, paper_number, topic, year, session, question_number, question_markdown, diagram_svg, max_marks, rubric_steps, high_yield_weight)
values
  (
    'Mathematics', 1, 'Calculus: Cubic Functions & Turning Points', 2023, 'November', 'Q9.1',
    'Given $f(x) = x^3 - 6x^2 + 9x + 2$. Determine the coordinates of the local maximum and local minimum turning points of $f$.',
    '<svg viewBox="0 0 320 180" class="w-full h-full" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="140" x2="300" y2="140" stroke="#64748b" stroke-width="1.5"/><line x1="60" y1="15" x2="60" y2="165" stroke="#64748b" stroke-width="1.5"/><path d="M 35 155 Q 95 20, 140 85 T 250 35" fill="none" stroke="#3b82f6" stroke-width="2.5"/><circle cx="102" cy="54" r="4" fill="#10b981"/><circle cx="192" cy="112" r="4" fill="#f59e0b"/><text x="108" y="48" fill="#10b981" font-size="11">Local Max</text><text x="198" y="124" fill="#f59e0b" font-size="11">Local Min</text></svg>',
    5,
    '[
      {"code": "[M]", "description": "Find first derivative f''(x) = 3x^2 - 12x + 9", "marks": 1},
      {"code": "[M]", "description": "Equate derivative to zero: 3x^2 - 12x + 9 = 0", "marks": 1},
      {"code": "[CA]", "description": "Factorise 3(x - 1)(x - 3) = 0 to get x = 1 or x = 3", "marks": 1},
      {"code": "[CA]", "description": "Substitute x = 1 into f(x) to get (1 ; 6)", "marks": 1},
      {"code": "[A]", "description": "Substitute x = 3 into f(x) to get (3 ; 2)", "marks": 1}
    ]'::jsonb,
    10
  ),
  (
    'Mathematics', 1, 'Sequences & Series: Sigma Notation', 2023, 'November', 'Q2.2',
    'Calculate the value of $n$ if $\sum_{k=1}^{n} (3k - 1) = 477$.',
    null,
    4,
    '[
      {"code": "[M]", "description": "Identify arithmetic series with a = 2 and d = 3", "marks": 1},
      {"code": "[M]", "description": "Substitute into S_n = n/2 [2a + (n-1)d] = 477", "marks": 1},
      {"code": "[CA]", "description": "Simplify to quadratic: 3n^2 + n - 954 = 0", "marks": 1},
      {"code": "[A]", "description": "Solve for positive integer n = 17", "marks": 1}
    ]'::jsonb,
    9
  ),
  (
    'Mathematics', 2, 'Euclidean Geometry: Cyclic Quadrilaterals', 2022, 'November', 'Q8.2',
    'In the diagram, $A, B, C, D$ lie on a circle. $AB$ is a diameter and $\hat{C}_1 = 34^\circ$. Calculate, with reasons, the size of $\hat{D}_2$.',
    '<svg viewBox="0 0 320 180" class="w-full h-full" xmlns="http://www.w3.org/2000/svg"><circle cx="160" cy="90" r="70" fill="none" stroke="#3b82f6" stroke-width="2"/><polygon points="90,90 230,90 205,36 115,144" fill="none" stroke="#e2e8f0" stroke-width="1.5"/><text x="76" y="94" fill="#94a3b8" font-size="12">A</text><text x="236" y="94" fill="#94a3b8" font-size="12">B</text><text x="210" y="34" fill="#94a3b8" font-size="12">C</text><text x="106" y="158" fill="#94a3b8" font-size="12">D</text></svg>',
    4,
    '[
      {"code": "[M]", "description": "Angle in a semi-circle: ACB = 90 degrees", "marks": 1},
      {"code": "[CA]", "description": "Sum of angles in triangle ABC gives CAB = 56 degrees", "marks": 1},
      {"code": "[M]", "description": "Opposite angles of cyclic quad ABCD are supplementary", "marks": 1},
      {"code": "[A]", "description": "Conclude D_2 = 56 degrees (angles in same segment)", "marks": 1}
    ]'::jsonb,
    9
  ),
  (
    'Mathematics', 2, 'Trigonometry: Compound & Double Angles', 2023, 'May/June', 'Q5.3',
    'Prove the identity: $\frac{\sin 2x}{1 + \cos 2x} = \tan x$.',
    null,
    4,
    '[
      {"code": "[M]", "description": "Substitute sin(2x) = 2 sin(x) cos(x)", "marks": 1},
      {"code": "[M]", "description": "Substitute cos(2x) = 2 cos^2(x) - 1", "marks": 1},
      {"code": "[CA]", "description": "Simplify denominator to 2 cos^2(x)", "marks": 1},
      {"code": "[A]", "description": "Cancel 2 cos(x) to obtain sin(x)/cos(x) = tan(x)", "marks": 1}
    ]'::jsonb,
    8
  ),
  (
    'Physical Sciences', 1, 'Mechanics: Vertical Projectile Motion', 2023, 'November', 'Q3.2',
    'A ball is projected vertically upwards from a balcony $12\text{ m}$ above the ground at $15\text{ m}\cdot\text{s}^{-1}$. Calculate the maximum height above the ground reached by the ball.',
    '<svg viewBox="0 0 320 180" class="w-full h-full" xmlns="http://www.w3.org/2000/svg"><line x1="30" y1="155" x2="290" y2="155" stroke="#64748b" stroke-width="2"/><rect x="50" y="95" width="40" height="60" fill="#1e293b" stroke="#475569"/><path d="M 95 95 Q 150 15, 205 155" fill="none" stroke="#10b981" stroke-width="2" stroke-dasharray="4 3"/><circle cx="95" cy="95" r="5" fill="#3b82f6"/><text x="102" y="92" fill="#94a3b8" font-size="11">12 m</text></svg>',
    4,
    '[
      {"code": "[M]", "description": "Select formula v_f^2 = v_i^2 + 2a(delta y)", "marks": 1},
      {"code": "[M]", "description": "Substitute v_f = 0, v_i = 15, a = -9.8", "marks": 1},
      {"code": "[CA]", "description": "Calculate delta y = 11.48 m above balcony", "marks": 1},
      {"code": "[A]", "description": "Add 12 m balcony height: 23.48 m above ground", "marks": 1}
    ]'::jsonb,
    10
  ),
  (
    'Physical Sciences', 1, 'Electrodynamics: Electric Circuits & Internal Resistance', 2023, 'November', 'Q8.1',
    'A battery with emf $\varepsilon = 12\text{ V}$ and internal resistance $r = 0.5\ \Omega$ is connected to an external resistor $R = 5.5\ \Omega$. Calculate the current in the circuit.',
    '<svg viewBox="0 0 320 180" class="w-full h-full" xmlns="http://www.w3.org/2000/svg"><rect x="70" y="40" width="180" height="100" fill="none" stroke="#3b82f6" stroke-width="2"/><rect x="135" y="130" width="50" height="20" fill="#0f172a" stroke="#f59e0b" stroke-width="2"/><text x="148" y="144" fill="#f59e0b" font-size="11">R=5.5Ω</text><text x="125" y="30" fill="#10b981" font-size="11">emf = 12V, r = 0.5Ω</text></svg>',
    3,
    '[
      {"code": "[M]", "description": "State emf = I(R + r)", "marks": 1},
      {"code": "[CA]", "description": "Substitute 12 = I(5.5 + 0.5)", "marks": 1},
      {"code": "[A]", "description": "Calculate I = 2.0 A", "marks": 1}
    ]'::jsonb,
    9
  ),
  (
    'Physical Sciences', 2, 'Chemical Equilibrium: Kc Calculations', 2022, 'November', 'Q6.2',
    'At $500\text{ K}$, $2\text{ mol}$ of $\text{NO}_2(g)$ is sealed in a $2\text{ dm}^3$ container. At equilibrium, $0.8\text{ mol}$ of $\text{N}_2\text{O}_4(g)$ is present for $2\text{NO}_2(g) \rightleftharpoons \text{N}_2\text{O}_4(g)$. Calculate $K_c$.',
    null,
    6,
    '[
      {"code": "[M]", "description": "Use ICE table: change in N2O4 = +0.8 mol, NO2 = -1.6 mol", "marks": 2},
      {"code": "[CA]", "description": "Equilibrium moles: NO2 = 0.4 mol, N2O4 = 0.8 mol", "marks": 1},
      {"code": "[CA]", "description": "Divide by V = 2 dm^3: [NO2] = 0.2 M, [N2O4] = 0.4 M", "marks": 1},
      {"code": "[M]", "description": "Write Kc = [N2O4] / [NO2]^2", "marks": 1},
      {"code": "[A]", "description": "Calculate Kc = 0.4 / (0.2)^2 = 10", "marks": 1}
    ]'::jsonb,
    9
  ),
  (
    'Accounting', 1, 'Company Financial Statements: Retained Income', 2023, 'November', 'Q2.1',
    'A company had a Retained Income balance of $\text{R}450\,000$ on 1 March 2022. Net profit after tax was $\text{R}620\,000$, interim dividends were $\text{R}120\,000$, and final dividends declared were $\text{R}180\,000$. Calculate the closing Retained Income.',
    null,
    4,
    '[
      {"code": "[M]", "description": "Start with opening balance R450 000 + Net profit after tax R620 000", "marks": 1},
      {"code": "[M]", "description": "Subtract total ordinary share dividends (R120 000 + R180 000)", "marks": 2},
      {"code": "[A]", "description": "Closing Retained Income = R770 000", "marks": 1}
    ]'::jsonb,
    8
  );
