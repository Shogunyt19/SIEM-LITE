import logging

from app.core.database import AsyncSessionLocal
from app.models.mitre import MitreTechnique

logger = logging.getLogger(__name__)

MITRE_TECHNIQUES = [
    # Reconnaissance
    {"id": "T1595", "name": "Active Scanning", "tactic": "reconnaissance", "platform": ["network"]},
    {"id": "T1596", "name": "Search Open Technical Databases", "tactic": "reconnaissance", "platform": ["network"]},
    # Resource Development
    {"id": "T1583", "name": "Acquire Infrastructure", "tactic": "resource-development", "platform": ["cloud"]},
    # Initial Access
    {"id": "T1566", "name": "Phishing", "tactic": "initial-access", "platform": ["windows", "linux", "mac"]},
    {"id": "T1566.001", "name": "Spearphishing Attachment", "tactic": "initial-access", "platform": ["windows", "linux", "mac"]},
    {"id": "T1566.002", "name": "Spearphishing Link", "tactic": "initial-access", "platform": ["windows", "linux", "mac"]},
    {"id": "T1190", "name": "Exploit Public-Facing Application", "tactic": "initial-access", "platform": ["windows", "linux", "mac", "cloud"]},
    {"id": "T1078", "name": "Valid Accounts", "tactic": "initial-access", "platform": ["windows", "linux", "mac", "cloud"]},
    # Execution
    {"id": "T1059", "name": "Command and Scripting Interpreter", "tactic": "execution", "platform": ["windows", "linux", "mac"]},
    {"id": "T1059.001", "name": "PowerShell", "tactic": "execution", "platform": ["windows"]},
    {"id": "T1059.003", "name": "Windows Command Shell", "tactic": "execution", "platform": ["windows"]},
    {"id": "T1059.004", "name": "Unix Shell", "tactic": "execution", "platform": ["linux", "mac"]},
    {"id": "T1053", "name": "Scheduled Task/Job", "tactic": "execution", "platform": ["windows", "linux", "mac"]},
    {"id": "T1204", "name": "User Execution", "tactic": "execution", "platform": ["windows", "linux", "mac"]},
    # Persistence
    {"id": "T1543", "name": "Create or Modify System Process", "tactic": "persistence", "platform": ["windows", "linux", "mac"]},
    {"id": "T1547", "name": "Boot or Logon Autostart Execution", "tactic": "persistence", "platform": ["windows", "linux", "mac"]},
    {"id": "T1136", "name": "Create Account", "tactic": "persistence", "platform": ["windows", "linux", "mac", "cloud"]},
    {"id": "T1098", "name": "Account Manipulation", "tactic": "persistence", "platform": ["windows", "linux", "mac", "cloud"]},
    # Privilege Escalation
    {"id": "T1068", "name": "Exploitation for Privilege Escalation", "tactic": "privilege-escalation", "platform": ["windows", "linux", "mac"]},
    {"id": "T1055", "name": "Process Injection", "tactic": "privilege-escalation", "platform": ["windows", "linux", "mac"]},
    {"id": "T1548", "name": "Abuse Elevation Control Mechanism", "tactic": "privilege-escalation", "platform": ["windows", "linux", "mac"]},
    # Defense Evasion
    {"id": "T1562", "name": "Impair Defenses", "tactic": "defense-evasion", "platform": ["windows", "linux", "mac", "cloud"]},
    {"id": "T1070", "name": "Indicator Removal", "tactic": "defense-evasion", "platform": ["windows", "linux", "mac"]},
    {"id": "T1036", "name": "Masquerading", "tactic": "defense-evasion", "platform": ["windows", "linux", "mac"]},
    {"id": "T1027", "name": "Obfuscated Files or Information", "tactic": "defense-evasion", "platform": ["windows", "linux", "mac"]},
    # Credential Access
    {"id": "T1003", "name": "OS Credential Dumping", "tactic": "credential-access", "platform": ["windows", "linux", "mac"]},
    {"id": "T1003.001", "name": "LSASS Memory", "tactic": "credential-access", "platform": ["windows"]},
    {"id": "T1110", "name": "Brute Force", "tactic": "credential-access", "platform": ["windows", "linux", "mac", "cloud"]},
    {"id": "T1555", "name": "Credentials from Password Stores", "tactic": "credential-access", "platform": ["windows", "linux", "mac"]},
    # Discovery
    {"id": "T1082", "name": "System Information Discovery", "tactic": "discovery", "platform": ["windows", "linux", "mac"]},
    {"id": "T1083", "name": "File and Directory Discovery", "tactic": "discovery", "platform": ["windows", "linux", "mac"]},
    {"id": "T1046", "name": "Network Service Discovery", "tactic": "discovery", "platform": ["windows", "linux", "mac"]},
    {"id": "T1057", "name": "Process Discovery", "tactic": "discovery", "platform": ["windows", "linux", "mac"]},
    # Lateral Movement
    {"id": "T1021", "name": "Remote Services", "tactic": "lateral-movement", "platform": ["windows", "linux", "mac"]},
    {"id": "T1021.001", "name": "Remote Desktop Protocol", "tactic": "lateral-movement", "platform": ["windows"]},
    {"id": "T1021.004", "name": "SSH", "tactic": "lateral-movement", "platform": ["linux", "mac"]},
    {"id": "T1550", "name": "Use Alternate Authentication Material", "tactic": "lateral-movement", "platform": ["windows"]},
    # Collection
    {"id": "T1005", "name": "Data from Local System", "tactic": "collection", "platform": ["windows", "linux", "mac"]},
    {"id": "T1056", "name": "Input Capture", "tactic": "collection", "platform": ["windows", "linux", "mac"]},
    {"id": "T1113", "name": "Screen Capture", "tactic": "collection", "platform": ["windows", "linux", "mac"]},
    # Command and Control
    {"id": "T1071", "name": "Application Layer Protocol", "tactic": "command-and-control", "platform": ["windows", "linux", "mac"]},
    {"id": "T1095", "name": "Non-Application Layer Protocol", "tactic": "command-and-control", "platform": ["windows", "linux", "mac"]},
    {"id": "T1572", "name": "Protocol Tunneling", "tactic": "command-and-control", "platform": ["windows", "linux", "mac"]},
    # Exfiltration
    {"id": "T1041", "name": "Exfiltration Over C2 Channel", "tactic": "exfiltration", "platform": ["windows", "linux", "mac"]},
    {"id": "T1048", "name": "Exfiltration Over Alternative Protocol", "tactic": "exfiltration", "platform": ["windows", "linux", "mac"]},
    {"id": "T1567", "name": "Exfiltration Over Web Service", "tactic": "exfiltration", "platform": ["windows", "linux", "mac"]},
    # Impact
    {"id": "T1486", "name": "Data Encrypted for Impact", "tactic": "impact", "platform": ["windows", "linux", "mac"]},
    {"id": "T1490", "name": "Inhibit System Recovery", "tactic": "impact", "platform": ["windows", "linux", "mac"]},
    {"id": "T1498", "name": "Network Denial of Service", "tactic": "impact", "platform": ["windows", "linux", "mac", "cloud"]},
    {"id": "T1485", "name": "Data Destruction", "tactic": "impact", "platform": ["windows", "linux", "mac", "cloud"]},
]


async def seed_mitre_techniques():
    """Seed MITRE ATT&CK techniques into database if not already present."""
    try:
        async with AsyncSessionLocal() as db:
            for t in MITRE_TECHNIQUES:
                existing = await db.get(MitreTechnique, t["id"])
                if not existing:
                    db.add(MitreTechnique(**t))
            await db.commit()
        logger.info(f"MITRE techniques seeded: {len(MITRE_TECHNIQUES)} techniques")
    except Exception as e:
        logger.error(f"Failed to seed MITRE techniques: {e}")
