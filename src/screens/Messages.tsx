import { usePresence } from '../data/usePresence';
import { useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Action, Chips, Dialog, Form, Row, Tag, Title } from '../components/Controls';
import { notices } from '../data/fixtures';
import { Moves, MoveProvider } from '../components/Moves';
import { decideRequest, loadRequests } from '../data/tasks';
import { useProfile } from '../data/useAuth';
import { canDecide, displayDate, eventTime, requestStatuses, taskTypes } from '../logic/tasks';
import { ui } from '../theme';
import { useTaskSave } from './Tasks';

type RequestPage = Awaited<ReturnType<typeof loadRequests>>;
type TaskRequest = RequestPage['rows'][number];

function RequestDetails({
  request,
  close,
}: {
  request: TaskRequest;
  close: (feedback?: string) => void;
}) {
  const { badge } = usePresence();
  const { role } = useProfile();
  const { busy, submit, alert } = useTaskSave(() =>
    close('Zahtevek je že obravnavan ali pa odločitev ni dovoljena. Preveri osveženi seznam.'),
  );
  function decide(approve: boolean) {
    if (!canDecide(role, request.status)) return;
    void submit(
      () => decideRequest(request.id, approve),
      () => close(approve ? 'Zahtevek potrjen. Opravilo je ustvarjeno.' : 'Zahtevek zavrnjen.'),
    );
  }
  return (
    <Dialog
      title={taskTypes[request.vrsta]}
      close={() => {
        if (!busy) close();
      }}
    >
      <View style={ui.row}>
        <Tag value={requestStatuses[request.status]} />
      </View>
      <Text style={ui.bold}>{request.horse}</Text>
      <Text style={ui.body}>
        {displayDate(request.datum)} · {request.predvideni_cas.slice(0, 5)}
      </Text>
      {request.proposer && (
        <Text style={ui.body}>
          Predlagatelj · {request.proposer}
          {badge(request.predlagatelj_id)}
        </Text>
      )}
      <Row title="Navodila" sub={request.navodila} />
      <Text style={ui.note}>Oddano · {eventTime(request.ustvarjeno_ob)}</Text>
      {request.odloceno_ob && (
        <Text style={ui.note}>Odločeno · {eventTime(request.odloceno_ob)}</Text>
      )}
      {alert}
      {busy ? (
        <Text style={ui.note}>Shranjujem odločitev …</Text>
      ) : (
        canDecide(role, request.status) && (
          <>
            <Action label="Potrdi zahtevek" kind="dark" run={() => decide(true)} />
            <Action label="Zavrni zahtevek" kind="danger" run={() => decide(false)} />
          </>
        )
      )}
    </Dialog>
  );
}

function Requests() {
  const { badge } = usePresence();
  const profile = useProfile();
  const [requests, setRequests] = useState<RequestPage | null>();
  const [page, setPage] = useState(0);
  const [selected, select] = useState<TaskRequest>();
  const [feedback, setFeedback] = useState('');
  const [attempt, retry] = useState(0);

  useEffect(() => {
    let active = true;
    loadRequests(profile, page).then(
      (result) => {
        if (active) setRequests(result);
      },
      () => {
        if (active) setRequests(null);
      },
    );
    return () => {
      active = false;
    };
  }, [profile, page, attempt]);

  function reload(nextPage = 0, message = '') {
    setPage(nextPage);
    setFeedback(message);
    setRequests(undefined);
    retry((n) => n + 1);
  }

  return (
    <View style={ui.card}>
      <Text style={ui.eyebrow}>
        {profile.role === 'vodja' ? 'Zahtevki za opravila' : 'Moji zahtevki'}
      </Text>
      {!!feedback && (
        <Text accessibilityRole="alert" style={ui.bold}>
          {feedback}
        </Text>
      )}
      {requests === null ? (
        <>
          <Text style={ui.note}>Zahtevkov ni mogoče naložiti. Preveri povezavo.</Text>
          <Action label="Poskusi znova" run={() => reload(page)} />
        </>
      ) : !requests ? (
        <Text style={ui.note}>Nalagam zahtevke …</Text>
      ) : (
        <>
          <Action label="Osveži seznam" run={() => reload()} />
          {(page > 0 || requests.hasMore) && (
            <View style={[ui.row, { flexWrap: 'wrap' }]}>
              {page > 0 && <Action label="‹ Prejšnja" run={() => reload(page - 1)} />}
              <Text style={ui.note}>Stran {page + 1}</Text>
              {requests.hasMore && <Action label="Naslednja ›" run={() => reload(page + 1)} />}
            </View>
          )}
          {!requests.rows.length && <Text style={ui.note}>Ni zahtevkov.</Text>}
          {requests.rows.map((request) => (
            <Row
              key={request.id}
              title={taskTypes[request.vrsta] + ' · ' + request.horse}
              sub={[
                request.proposer && request.proposer + badge(request.predlagatelj_id),
                displayDate(request.datum) + ' · ' + request.predvideni_cas.slice(0, 5),
                requestStatuses[request.status],
              ]
                .filter(Boolean)
                .join('\n')}
              icon="tasks"
              run={() => select(request)}
            />
          ))}
        </>
      )}
      {selected && (
        <RequestDetails
          request={selected}
          close={(message) => {
            select(undefined);
            if (message) reload(0, message);
          }}
        />
      )}
    </View>
  );
}

export function Messages() {
  const { role } = useProfile();
  const manager = role === 'vodja';
  const [filter, set] = useState('Vsa');
  const [compose, show] = useState(false);
  const [notice, open] = useState<(typeof notices)[number]>();
  return (
    <>
      <Title caption="Center za obvestila" title="Sporočila">
        <Action
          label={manager ? 'Objavi · demo' : 'Novo · demo'}
          icon="plus"
          kind="dark"
          run={() => show(true)}
        />
      </Title>
      {role !== 'konjar' && (
        <>
          <Chips values={['Vsa', 'Zahtevki', 'Obvestila']} value={filter} select={set} />
          {filter !== 'Obvestila' && (
            <>
              <MoveProvider>
                <Moves inbox />
              </MoveProvider>
              <Requests />
            </>
          )}
        </>
      )}
      {filter !== 'Zahtevki' && (
        <View style={ui.card}>
          <Text style={ui.eyebrow}>Obvestila · demo</Text>
          {notices.map((n, i) => (
            <Row
              key={n.title}
              icon={i ? 'shield' : 'bell'}
              title={n.title}
              sub={n.from + ' · Demo\n' + n.body}
              run={() => open(n)}
            />
          ))}
        </View>
      )}
      {notice && (
        <Dialog title={notice.title} close={() => open(undefined)}>
          <Text style={ui.eyebrow}>{notice.from} · Demo</Text>
          <Text style={ui.body}>{notice.body}</Text>
        </Dialog>
      )}
      {compose && (
        <Dialog title={manager ? 'Objavi obvestilo' : 'Novo sporočilo'} close={() => show(false)}>
          <Form
            fields={
              manager
                ? [
                    ['subject', 'Naslov', ''],
                    ['body', 'Sporočilo', '', 'long'],
                    ['to', 'Prejemniki', 'Vsi člani', ['Vsi člani', 'Zaposleni', 'Trenerji']],
                  ]
                : [
                    [
                      'to',
                      'Prejemnik',
                      'Pisarna kluba',
                      ['Pisarna kluba', 'Moj trener', 'Oskrba konj'],
                    ],
                    ['subject', 'Zadeva', ''],
                    ['body', 'Sporočilo', '', 'long'],
                  ]
            }
            label={manager ? 'Objavi obvestilo · demo' : 'Pošlji sporočilo · demo'}
            save={() => {
              show(false);
              Alert.alert('Predstavitev', 'Nič ni bilo poslano ali objavljeno.');
            }}
          >
            <Text style={ui.note}>Vizualni demo brez pošiljanja.</Text>
          </Form>
        </Dialog>
      )}
    </>
  );
}
