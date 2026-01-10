-- Run these commands in your Production database via the Database pane
-- First, clean up old data if it exists

DELETE FROM answers;
DELETE FROM attempts;
DELETE FROM schedules;
DELETE FROM purchases;
DELETE FROM questions;
DELETE FROM mock_sets;
DELETE FROM sections;
DELETE FROM namespaces WHERE id != 2;

-- Insert Deloitte NLA namespace (if not exists)
INSERT INTO namespaces (id, name, description, created_by, created_at) 
VALUES (2, 'Deloitte NLA Mocks', 'Deloitte NLA Mock Tests', '52251610', '2026-01-10 09:04:44.229002')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- Insert Mock 1
INSERT INTO mock_sets (id, namespace_id, title, description, price, duration_minutes, created_at, created_by)
VALUES (5, 2, 'Mock 1', 'Deloitte NLA Mock Test 1 - Comprehensive assessment covering Quantitative Ability, Logical Reasoning, Language Skills, Technical MCQs, and Coding', 0, 120, '2026-01-10 09:04:53.416032', '52251610')
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

-- Insert Sections
INSERT INTO sections (id, mock_set_id, name, type, "order") VALUES
(1, 5, 'Quantitative Ability', 'aptitude', 1),
(2, 5, 'Logical Reasoning', 'reasoning', 2),
(3, 5, 'Language Skills (English)', 'aptitude', 3),
(4, 5, 'Technical MCQs', 'aptitude', 4),
(5, 5, 'Coding', 'coding', 5)
ON CONFLICT (id) DO NOTHING;

-- Insert Questions (MCQ - Quantitative Ability)
INSERT INTO questions (id, mock_set_id, section_id, type, question_text, options, correct_answer, marks) VALUES
(25, 5, 1, 'MCQ', 'If A:B = 3:5 and A + B = 64, what is A?', '["20", "24", "30", "32"]', '24', 1),
(26, 5, 1, 'MCQ', 'A man travels from P to Q at 60 km/h and returns at 40 km/h. What is his average speed for the round trip?', '["48 km/h", "50 km/h", "49 km/h", "45 km/h"]', '48 km/h', 1),
(27, 5, 1, 'MCQ', 'A can finish a piece of work in 12 days and B in 18 days. Working together, how long will they take?', '["7 days", "7.2 days", "6 days", "8 days"]', '7.2 days', 1),
(28, 5, 1, 'MCQ', 'A commodity''s price increases by 20% and then decreases by 10%. Net percent change is:', '["10% increase", "8% increase", "8% decrease", "No change"]', '8% increase', 1),
(29, 5, 1, 'MCQ', 'A trader bought an article for ₹500 and sold it for ₹575. Profit percent = ?', '["10%", "12%", "15%", "20%"]', '15%', 1),
(30, 5, 1, 'MCQ', 'Simple interest on a sum for 3 years at 6% p.a. is ₹180. The principal is:', '["₹1000", "₹900", "₹1200", "₹1500"]', '₹1000', 1),
(31, 5, 1, 'MCQ', 'Two fair dice are rolled. Probability that the sum is 7 = ?', '["1/3", "1/6", "1/9", "1/12"]', '1/6', 1),
(32, 5, 1, 'MCQ', 'If 5 men or 8 women can finish a piece of work in 24 days, in how many days will 2 men and 3 women finish it?', '["40 days", "48 days", "30 days", "36 days"]', '36 days', 1),
(33, 5, 1, 'MCQ', 'If the ratio of two numbers is 4:5 and their LCM is 180, their HCF is:', '["4", "5", "9", "10"]', '9', 1),
(34, 5, 1, 'MCQ', 'Area of a circle is 154 sq. units. Radius is (π = 22/7):', '["5", "7", "6", "4"]', '7', 1)
ON CONFLICT (id) DO NOTHING;

-- Insert Questions (MCQ - Logical Reasoning)
INSERT INTO questions (id, mock_set_id, section_id, type, question_text, options, correct_answer, marks) VALUES
(35, 5, 2, 'MCQ', 'Series: 2, 6, 18, 54, ? → next term is:', '["108", "162", "216", "120"]', '162', 1),
(36, 5, 2, 'MCQ', 'If in a code LANGUAGE → KZQXGF, what is the code for WORD?', '["DLFI", "DLUR", "DCUR", "DLSR"]', 'DLUR', 1),
(37, 5, 2, 'MCQ', 'Syllogism: Statements: (1) All X are Y. (2) Some Y are Z. Which conclusion follows?', '["Some X are Z", "All Y are X", "Some Y are X", "No conclusion"]', 'No conclusion', 1),
(38, 5, 2, 'MCQ', 'In a row of 10 people, A is 3rd from left and B is 5th from right. How many people are between A and B?', '["1", "2", "3", "4"]', '3', 1),
(39, 5, 2, 'MCQ', 'Logical puzzle: P, Q, R, S sit in a circle facing centre. P is to the immediate left of Q. R is opposite P. Who sits to the right of R?', '["P", "Q", "S", "Cannot be determined"]', 'S', 1),
(40, 5, 2, 'MCQ', 'If all roses are flowers, and some flowers are red, can we say some roses are red?', '["Yes", "No", "Only if all flowers are red", "Cannot determine"]', 'Cannot determine', 1),
(41, 5, 2, 'MCQ', 'Find the odd one out: 2, 3, 5, 9, 11, 13', '["9", "5", "13", "3"]', '9', 1),
(42, 5, 2, 'MCQ', 'Diagrammatic/sequence: Which figure comes next in the pattern? (A, B, C, ...)', '["Fig1", "Fig2", "Fig3", "Fig4"]', 'Fig2', 1),
(43, 5, 2, 'MCQ', 'If TRAIN → VSCTL (each letter +2), then CAR → ?', '["ECT", "EAT", "DBT", "CAT"]', 'ECT', 1),
(44, 5, 2, 'MCQ', 'Blood relations: Pointing to a photo, Rahul says, "This man''s daughter is the only daughter of my father." How is the man in the photo related to Rahul?', '["Father", "Brother", "Son", "Rahul himself"]', 'Rahul himself', 1),
(45, 5, 2, 'MCQ', 'Statement: "If it rains, then the ground will be wet." Which is the contrapositive?', '["If the ground is wet, it rained.", "If the ground is not wet, it did not rain.", "If it is not raining, then the ground is not wet.", "If the ground is wet, it did not rain."]', 'If the ground is not wet, it did not rain.', 1),
(46, 5, 2, 'MCQ', 'Pattern puzzle (digits): 7 14 28 56 ? (what rule?) → next:', '["70", "112", "84", "96"]', '112', 1)
ON CONFLICT (id) DO NOTHING;

-- Insert Questions (MCQ - Language Skills)
INSERT INTO questions (id, mock_set_id, section_id, type, question_text, options, correct_answer, marks) VALUES
(47, 5, 3, 'MCQ', 'Choose the correctly punctuated sentence:', '["Lets eat, Grandma.", "Let''s eat Grandma.", "Let''s eat, Grandma.", "Lets eat Grandma."]', 'Let''s eat, Grandma.', 1),
(48, 5, 3, 'MCQ', 'Choose the word closest in meaning to "abate":', '["increase", "reduce", "commence", "accept"]', 'reduce', 1),
(49, 5, 3, 'MCQ', 'Fill in the blank: She ___ to the market every Sunday.', '["go", "goes", "went", "going"]', 'goes', 1),
(50, 5, 3, 'MCQ', 'Error spotting: "Each of the players are ready."', '["Each", "of", "are", "No error"]', 'are', 1),
(51, 5, 3, 'MCQ', 'Choose correct article: He is ___ honest man.', '["a", "an", "the", "no article"]', 'an', 1),
(52, 5, 3, 'MCQ', 'Select the best completion: "Despite ___ rain, the match continued."', '["the", "of the", "of", "a"]', 'the', 1),
(53, 5, 3, 'MCQ', 'Synonym of "concur":', '["disagree", "agree", "confuse", "exclude"]', 'agree', 1),
(54, 5, 3, 'MCQ', 'Choose correct sentence:', '["She suggested me to go.", "She suggested going.", "She suggested that I go.", "Both B and C"]', 'Both B and C', 1),
(55, 5, 3, 'MCQ', 'Word usage: I have ___ homework to do tonight.', '["much", "many", "a number of", "few"]', 'much', 1),
(56, 5, 3, 'MCQ', 'Antonym of "lucid":', '["clear", "obscure", "bright", "transparent"]', 'obscure', 1),
(57, 5, 3, 'MCQ', 'Choose best replacement: "He is responsible for the mistake." → Passive is:', '["The mistake is responsible for him.", "He was made responsible by the mistake.", "The mistake was caused by him.", "The mistake is his responsibility."]', 'The mistake was caused by him.', 1),
(58, 5, 3, 'MCQ', 'Fill in: "If I ___ you, I would apologize."', '["am", "were", "was", "be"]', 'were', 1),
(59, 5, 3, 'MCQ', 'Choose correct preposition: "She is proficient ___ Python."', '["in", "at", "on", "with"]', 'in', 1)
ON CONFLICT (id) DO NOTHING;

-- Insert Questions (MCQ - Technical)
INSERT INTO questions (id, mock_set_id, section_id, type, question_text, options, correct_answer, marks) VALUES
(60, 5, 4, 'MCQ', 'What is the time complexity of binary search on a sorted array of size n?', '["O(n)", "O(log n)", "O(n log n)", "O(1)"]', 'O(log n)', 1),
(61, 5, 4, 'MCQ', 'Which data structure uses FIFO order?', '["Stack", "Queue", "Tree", "Graph"]', 'Queue', 1),
(62, 5, 4, 'MCQ', 'In SQL, which command is used to remove all rows from a table but keep the structure?', '["DROP TABLE", "DELETE FROM table", "TRUNCATE TABLE", "REMOVE TABLE"]', 'TRUNCATE TABLE', 1),
(63, 5, 4, 'MCQ', 'Which of the following is NOT a NoSQL database?', '["MongoDB", "Cassandra", "MySQL", "Redis"]', 'MySQL', 1),
(64, 5, 4, 'MCQ', 'In object-oriented programming, which concept allows using a single interface with different underlying forms?', '["Inheritance", "Encapsulation", "Polymorphism", "Abstraction"]', 'Polymorphism', 1),
(65, 5, 4, 'MCQ', 'Which HTTP method is idempotent?', '["POST", "GET", "PATCH", "CONNECT"]', 'GET', 1),
(66, 5, 4, 'MCQ', 'Which sorting algorithm has worst-case O(n²) and is in-place?', '["Merge sort", "Quick sort", "Heap sort", "Bubble sort"]', 'Bubble sort', 1),
(67, 5, 4, 'MCQ', 'RAID level that provides mirroring is:', '["RAID 0", "RAID 1", "RAID 5", "RAID 6"]', 'RAID 1', 1),
(68, 5, 4, 'MCQ', 'What does DNS stand for?', '["Digital Name System", "Domain Number Service", "Domain Name System", "Distributed Name Server"]', 'Domain Name System', 1),
(69, 5, 4, 'MCQ', 'Which layer of OSI is responsible for routing?', '["Transport", "Network", "Data Link", "Session"]', 'Network', 1),
(70, 5, 4, 'MCQ', 'In C, what is the output of: printf("%d", sizeof(char)); ?', '["1", "2", "4", "Depends on compiler"]', '1', 1),
(71, 5, 4, 'MCQ', 'Which of these is a mutable data type in Python?', '["tuple", "list", "string", "frozenset"]', 'list', 1),
(72, 5, 4, 'MCQ', 'ACID property that ensures transactions are all-or-nothing is:', '["Atomicity", "Consistency", "Isolation", "Durability"]', 'Atomicity', 1),
(73, 5, 4, 'MCQ', 'Which algorithm is used to find the shortest path in a weighted graph (non-negative weights)?', '["Kruskal", "Prim", "Dijkstra", "Bellman-Ford"]', 'Dijkstra', 1),
(74, 5, 4, 'MCQ', 'Which of the following is true about pointers in Java?', '["Java supports explicit pointers.", "Java has pointer arithmetic.", "Java doesn''t expose pointers to programmers.", "Java pointers are used for file I/O."]', 'Java doesn''t expose pointers to programmers.', 1),
(75, 5, 4, 'MCQ', 'What is the default port for HTTPS?', '["80", "21", "443", "8080"]', '443', 1),
(76, 5, 4, 'MCQ', 'Which data structure is best for implementing recursion?', '["Queue", "Stack", "Linked list", "Heap"]', 'Stack', 1),
(77, 5, 4, 'MCQ', 'In Linux, which command lists files including hidden ones?', '["ls -a", "ls -l", "dir", "list"]', 'ls -a', 1),
(78, 5, 4, 'MCQ', 'Which one is used for version control?', '["Jenkins", "Git", "Docker", "Kubernetes"]', 'Git', 1),
(79, 5, 4, 'MCQ', 'Which of the following is a linear data structure?', '["Tree", "Graph", "Array", "Hash table"]', 'Array', 1),
(80, 5, 4, 'MCQ', 'The process of finding and fixing bugs is called:', '["Compiling", "Debugging", "Linking", "Refactoring"]', 'Debugging', 1),
(81, 5, 4, 'MCQ', 'Which of these is NOT a type of machine learning?', '["Supervised", "Unsupervised", "Reinforcement", "Deterministic"]', 'Deterministic', 1),
(82, 5, 4, 'MCQ', 'Which protocol is used to send e-mail?', '["FTP", "SMTP", "HTTP", "SNMP"]', 'SMTP', 1),
(83, 5, 4, 'MCQ', 'Which is true about RESTful APIs?', '["REST uses SOAP envelopes.", "REST is stateful.", "REST uses HTTP verbs and stateless communication.", "REST requires XML only."]', 'REST uses HTTP verbs and stateless communication.', 1),
(84, 5, 4, 'MCQ', 'Which complexity describes building a balanced BST by inserting n items in arbitrary order? (average)', '["O(n log n)", "O(n²)", "O(n)", "O(log n)"]', 'O(n log n)', 1),
(85, 5, 4, 'MCQ', 'Which of the following is a cryptographic hash function?', '["AES", "RSA", "SHA-256", "TLS"]', 'SHA-256', 1),
(86, 5, 4, 'MCQ', 'Which layer handles end-to-end communication?', '["Application", "Transport", "Network", "Data Link"]', 'Transport', 1),
(87, 5, 4, 'MCQ', 'What is a mutex used for?', '["Memory allocation", "Ensuring single access to a critical section", "Sorting data", "Network routing"]', 'Ensuring single access to a critical section', 1),
(88, 5, 4, 'MCQ', 'Which SQL clause is used to filter groups (aggregate results)?', '["WHERE", "GROUP BY", "HAVING", "ORDER BY"]', 'HAVING', 1),
(89, 5, 4, 'MCQ', 'A function that calls itself is called:', '["Looping", "Recursion", "Iteration", "Callback"]', 'Recursion', 1)
ON CONFLICT (id) DO NOTHING;

-- Insert Coding Questions
INSERT INTO questions (id, mock_set_id, section_id, type, question_text, options, correct_answer, marks, code_template, test_cases, allowed_languages) VALUES
(90, 5, 5, 'CODING', 'Given an array of integers, find the length of the longest subarray with sum = 0.

Input: n (size), array elements
Output: length (integer)
Constraints: n ≤ 10^5, elements can be negative.

Example:
Input: n=8, arr = [15, -2, 2, -8, 1, 7, 10, 23]
Output: 5 (subarray [-2,2,-8,1,7] sums to 0)

Hint: Use prefix-sum + hashmap (map sum → earliest index). O(n) time, O(n) space.', NULL, 'CODE_EXECUTION', 5, 
'{"c": "#include <stdio.h>\n\nint main() {\n    int n;\n    scanf(\"%d\", &n);\n    int arr[n];\n    for(int i = 0; i < n; i++) scanf(\"%d\", &arr[i]);\n    // Your code here\n    return 0;\n}", "cpp": "#include <iostream>\n#include <unordered_map>\nusing namespace std;\n\nint main() {\n    int n;\n    cin >> n;\n    int arr[n];\n    for(int i = 0; i < n; i++) cin >> arr[i];\n    // Your code here\n    return 0;\n}", "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        int n = sc.nextInt();\n        int[] arr = new int[n];\n        for(int i = 0; i < n; i++) arr[i] = sc.nextInt();\n        // Your code here\n    }\n}", "python": "# Your code here\nn = int(input())\narr = list(map(int, input().split()))\n\n# Implement your solution\n", "javascript": "const readline = require(\"readline\");\nconst rl = readline.createInterface({ input: process.stdin });\nlet lines = [];\nrl.on(\"line\", (line) => lines.push(line));\nrl.on(\"close\", () => {\n    const n = parseInt(lines[0]);\n    const arr = lines[1].split(\" \").map(Number);\n    // Your code here\n});"}',
'[{"input": "8\n15 -2 2 -8 1 7 10 23", "expectedOutput": "5"}, {"input": "5\n1 2 3 -3 -2", "expectedOutput": "4"}, {"input": "3\n1 2 3", "expectedOutput": "0"}]',
'["python", "java", "c", "cpp", "javascript"]'),
(91, 5, 5, 'CODING', 'Given a string s, return the length of the longest substring without repeating characters.

Input: one string s (length ≤ 10^5)
Output: integer (length)

Example:
Input: s = "pwwkew"
Output: 3 (substring "wke")

Hint: Sliding window with character index map. O(n) time, O(min(n, charset)) space.', NULL, 'CODE_EXECUTION', 5,
'{"c": "#include <stdio.h>\n#include <string.h>\n\nint main() {\n    char s[100001];\n    scanf(\"%s\", s);\n    // Your code here\n    return 0;\n}", "cpp": "#include <iostream>\n#include <unordered_map>\nusing namespace std;\n\nint main() {\n    string s;\n    cin >> s;\n    // Your code here\n    return 0;\n}", "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.nextLine();\n        // Your code here\n    }\n}", "python": "# Your code here\ns = input().strip()\n\n# Implement your solution\n", "javascript": "const readline = require(\"readline\");\nconst rl = readline.createInterface({ input: process.stdin });\nrl.on(\"line\", (s) => {\n    // Your code here\n    rl.close();\n});"}',
'[{"input": "pwwkew", "expectedOutput": "3"}, {"input": "abcabcbb", "expectedOutput": "3"}, {"input": "bbbbb", "expectedOutput": "1"}, {"input": "abcdef", "expectedOutput": "6"}]',
'["python", "java", "c", "cpp", "javascript"]')
ON CONFLICT (id) DO NOTHING;
