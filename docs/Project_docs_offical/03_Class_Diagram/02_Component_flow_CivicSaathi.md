# Component Flows in Civic Saathi

Note: arrows below represent process/control flow (the order components are touched as a
complaint moves through the system), not strict data-creation dependencies. For example,
Department records exist ahead of time and are only *read* during Complaint Assignment, even
though Department Management is drawn after it in the flow.

                               CIVICSAATHI
                           Component Wireframe

                    +--------------------------------+
                    | Authentication & Authorization |
                    +---------------+----------------+
                                    |
                    +---------------v----------------+
                    |      User Management           |
                    +---------------+----------------+
                                    |
                    +---------------v----------------+
                    |     Complaint Management       |
                    +------+----------------+--------+
                           |                |
                +----------v---+      +-----v-----------+
                | Location      |      | Media          |
                | Management    |      | Management     |
                +----------+----+      +------+---------+
                           |                  |
                           +--------+---------+
                                    |
                         +----------v-----------+
                         | Complaint Assignment |
                         +----------+-----------+
                                    |
                    +---------------v----------------+
                    | Department Management          |
                    +---------------+----------------+
                                    |
                    +---------------v----------------+
                    | Work Order Management          |
                    +---------------+----------------+
                                    |
                    +---------------v----------------+
                    | Verification & Closure         |
                    +--------------------------------+
==========================================================================================================
                 ───────────────────────────────────────
                   Cross-Cutting Business Components
                 ───────────────────────────────────────

                                    +---------------------------+
                                    | Reporting & Analytics     |
                                    +-------------+-------------+
                                                  |
                                                  |
                                        +---------v----------+
                                        | Escalation &       |
                                        | Policy Management  |
                                        +----+-----------+---+
                                             |           |
                                             |           +-------> Work Order Management
                                             v
                                  +--------------------------+
                                  | Notification &           |
                                  | Communication             |
                                  +--------------------------+

(Escalation & Policy Management reads trend data FROM Reporting & Analytics, then triggers
"Escalation Generated" notifications OUT to Notification & Communication and creates work — this
matches the notification event list in the HLD.)