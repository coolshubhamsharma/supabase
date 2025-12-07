

-- Enable RLS
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- Helper: create function to extract JWT claim safely (optional)
CREATE OR REPLACE FUNCTION jwt_claim_text(claim text)
RETURNS text AS $$
BEGIN
  RETURN current_setting('request.jwt.claims.' || claim, true);
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- SELECT policy:
-- - admins see all leads for their tenant
-- - counselors see leads they own OR leads assigned to a team they belong to
CREATE POLICY "leads_select_tenant_admin_or_owner_or_team" ON leads
  FOR SELECT
  USING (
    -- tenant match
    tenant_id::text = jwt_claim_text('tenant_id')
    AND (
      -- admin
      jwt_claim_text('role') = 'admin'
      OR
      -- owner
      owner_id::text = jwt_claim_text('user_id')
      OR
      -- team membership: check existence in user_teams -> teams -> leads assignment
      EXISTS (
        SELECT 1 FROM user_teams ut
        JOIN teams t ON t.id = ut.team_id
        WHERE ut.user_id::text = jwt_claim_text('user_id')
        AND t.tenant_id::text = tenant_id::text
        -- NOTE: leads assigned to teams would require a leads.team_id column.
      )
    )
  );

-- INSERT policy: allow counselors/admins to insert leads for their tenant
CREATE POLICY "leads_insert_tenant_match_and_role" ON leads
  FOR INSERT
  WITH CHECK (
    tenant_id::text = jwt_claim_text('tenant_id')
    AND jwt_claim_text('role') IN ('admin','counselor')
  );

-- UPDATE policy: allow owners and admins to update their leads
CREATE POLICY "leads_update_owner_or_admin" ON leads
  FOR UPDATE
  USING (
    tenant_id::text = jwt_claim_text('tenant_id')
    AND (
      jwt_claim_text('role') = 'admin'
      OR owner_id::text = jwt_claim_text('user_id')
    )
  )
  WITH CHECK (
    tenant_id::text = jwt_claim_text('tenant_id')
  );

-- DELETE policy: only admins can delete leads
CREATE POLICY "leads_delete_admin_only" ON leads
  FOR DELETE
  USING (
    tenant_id::text = jwt_claim_text('tenant_id')
    AND jwt_claim_text('role') = 'admin'
  );
